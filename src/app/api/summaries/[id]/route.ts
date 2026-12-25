import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { SummaryActionSchema } from "@/lib/validation";
import { requireStaff } from "@/lib/auth";
import { buildFhirBundle } from "@/lib/ai/fhir-builder";
import { logAudit } from "@/lib/audit";
import type { SummarySection } from "@/lib/ai/summary-generator";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { session: staff, error } = await requireStaff(["DOCTOR", "ADMIN"]);
    if (error || !staff) return error!;

    const { id } = await params;
    const summary = await prisma.clinicalSummary.findUnique({
      where: { id },
      include: { patient: true },
    });
    if (!summary) return NextResponse.json({ error: "Summary not found" }, { status: 404 });

    const body = await request.json();
    const parsed = SummaryActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid summary action payload" }, { status: 400 });
    }

    const { action, notes, sections } = parsed.data;
    const statusMap: Record<string, string> = {
      REVIEWED: summary.status,
      EDITED: "DRAFT",
      APPROVED: "APPROVED",
      REJECTED: "REJECTED",
      RETURNED_CLARIFICATION: "NEEDS_CLARIFICATION",
      CONSULTATION_COMPLETED: "APPROVED",
    };

    const patientStatusMap: Record<string, string | undefined> = {
      APPROVED: "IN_CONSULTATION",
      RETURNED_CLARIFICATION: "RETURNED_CLARIFICATION",
      CONSULTATION_COMPLETED: "COMPLETED",
    };

    const updatedSections: SummarySection[] =
      sections ?? (JSON.parse(summary.contentJson) as SummarySection[]);

    const [entities] = await Promise.all([
      prisma.extractedEntity.findMany({ where: { patientId: summary.patientId } }),
    ]);

    const fhir = buildFhirBundle({
      patient: summary.patient,
      summaryId: summary.id,
      summaryStatus: statusMap[action] || summary.status,
      sections: updatedSections,
      medications: entities.filter((e) => e.category === "MEDICATION"),
      labs: entities.filter((e) => e.category === "LAB_TEST"),
    });

    const updated = await prisma.clinicalSummary.update({
      where: { id },
      data: {
        status: statusMap[action] || summary.status,
        contentJson: JSON.stringify(updatedSections),
        fhirBundleJson: JSON.stringify(fhir),
        reviewedById: staff.userId,
        reviewedAt: new Date(),
        reviewNotes: notes ?? summary.reviewNotes,
        version: { increment: sections ? 1 : 0 },
      },
      include: { reviewedBy: { select: { name: true, role: true } } },
    });

    const nextPatientStatus = patientStatusMap[action];
    if (nextPatientStatus) {
      await prisma.patient.update({
        where: { id: summary.patientId },
        data: { status: nextPatientStatus },
      });
    }

    await prisma.doctorReview.create({
      data: {
        patientId: summary.patientId,
        summaryId: summary.id,
        doctorId: staff.userId,
        action,
        notes: notes ?? null,
        diffJson: sections ? JSON.stringify({ editedSections: sections.length }) : null,
      },
    });

    await logAudit({
      actorId: staff.userId,
      actorRole: staff.role,
      actorName: staff.name,
      action: `SUMMARY_${action}`,
      resourceType: "ClinicalSummary",
      resourceId: summary.id,
      patientId: summary.patientId,
      details: { notes: notes ?? undefined },
    });

    return NextResponse.json({ summary: updated });
  } catch (err) {
    console.error("Summary update error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Failed to update clinical summary" }, { status: 500 });
  }
}
