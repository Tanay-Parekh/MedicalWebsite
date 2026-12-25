import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePatientOrStaff } from "@/lib/auth";
import { buildClinicalSummary } from "@/lib/ai/summary-generator";
import { buildFhirBundle } from "@/lib/ai/fhir-builder";
import { logAudit } from "@/lib/audit";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const { sessionId } = await params;
    const session = await prisma.clinicalSession.findUnique({
      where: { id: sessionId },
      include: { patient: true },
    });
    if (!session) return NextResponse.json({ error: "Session not found" }, { status: 404 });

    const auth = await requirePatientOrStaff(session.patientId);
    if (auth.error) return auth.error;

    const [historyFields, extractedEntities, alerts] = await Promise.all([
      prisma.clinicalHistoryField.findMany({ where: { patientId: session.patientId } }),
      prisma.extractedEntity.findMany({
        where: { patientId: session.patientId },
        include: { document: { select: { fileName: true, docDate: true, docType: true } } },
      }),
      prisma.emergencyAlert.findMany({ where: { patientId: session.patientId } }),
    ]);

    const { sections, missingItems, alertSummaries } = buildClinicalSummary({
      patient: session.patient,
      historyFields,
      extractedEntities,
      alerts,
    });

    const durationSeconds = Math.max(
      1,
      Math.round((Date.now() - session.startedAt.getTime()) / 1000)
    );

    if (session.status !== "PAUSED_EMERGENCY") {
      await prisma.clinicalSession.update({
        where: { id: session.id },
        data: { status: "COMPLETED", completedAt: new Date(), durationSeconds },
      });
      await prisma.patient.update({
        where: { id: session.patientId },
        data: {
          status: alerts.some((a) => a.status === "ACTIVE") ? "EMERGENCY" : "WAITING_DOCTOR",
        },
      });
    }

    const existingSummary = await prisma.clinicalSummary.findUnique({
      where: { sessionId: session.id },
    });

    const summary = existingSummary
      ? await prisma.clinicalSummary.update({
          where: { id: existingSummary.id },
          data: {
            contentJson: JSON.stringify(sections),
            missingJson: JSON.stringify(missingItems),
            alertsJson: JSON.stringify(alertSummaries),
            version: { increment: 1 },
          },
        })
      : await prisma.clinicalSummary.create({
          data: {
            patientId: session.patientId,
            sessionId: session.id,
            status: "DRAFT",
            contentJson: JSON.stringify(sections),
            missingJson: JSON.stringify(missingItems),
            alertsJson: JSON.stringify(alertSummaries),
            generatedBy: session.aiEngineUsed,
          },
        });

    const fhir = buildFhirBundle({
      patient: session.patient,
      summaryId: summary.id,
      summaryStatus: summary.status,
      sections,
      medications: extractedEntities.filter((e) => e.category === "MEDICATION"),
      labs: extractedEntities.filter((e) => e.category === "LAB_TEST"),
    });

    const updatedSummary = await prisma.clinicalSummary.update({
      where: { id: summary.id },
      data: { fhirBundleJson: JSON.stringify(fhir) },
    });

    // Add timeline event for current visit if not already created
    const existingTimeline = await prisma.medicalTimelineEvent.findFirst({
      where: { patientId: session.patientId, eventType: "CURRENT_COMPLAINT" },
    });
    if (!existingTimeline) {
      await prisma.medicalTimelineEvent.create({
        data: {
          patientId: session.patientId,
          eventDate: new Date().toISOString().slice(0, 10),
          dateKnown: true,
          eventType: "CURRENT_COMPLAINT",
          title: `OPD Intake: ${session.patient.chiefSummary || "Structured intake completed"}`,
          description: `Pathway: ${session.pathway} | Completeness: ${session.completenessScore}%`,
          sourceLabel: "CareBridge Interview",
        },
      });
    }

    await logAudit({
      actorRole: auth.staff ? auth.staff.role : "PATIENT",
      actorName: auth.staff ? auth.staff.name : session.patient.fullName,
      action: "SUMMARY_GENERATED",
      resourceType: "ClinicalSummary",
      resourceId: updatedSummary.id,
      patientId: session.patientId,
      details: { completeness: session.completenessScore, pathway: session.pathway },
    });

    return NextResponse.json({ summary: updatedSummary, sections, missingItems, alertSummaries });
  } catch (err) {
    console.error("Complete session error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Failed to finalize intake summary" }, { status: 500 });
  }
}
