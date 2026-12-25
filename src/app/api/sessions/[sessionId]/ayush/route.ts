import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AyushAssessmentSchema } from "@/lib/validation";
import { requirePatientOrStaff } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export async function POST(
  request: Request,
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

    const body = await request.json();
    const parsed = AyushAssessmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid AYUSH assessment data" }, { status: 400 });
    }

    const ayush = await prisma.ayushAssessment.upsert({
      where: { sessionId: session.id },
      update: { ...parsed.data },
      create: {
        patientId: session.patientId,
        sessionId: session.id,
        ...parsed.data,
      },
    });

    await prisma.clinicalSession.update({
      where: { id: session.id },
      data: {
        status: "COMPLETED",
        completenessScore: 100,
        completedAt: new Date(),
        durationSeconds: Math.max(1, Math.round((Date.now() - session.startedAt.getTime()) / 1000)),
      },
    });

    await prisma.patient.update({
      where: { id: session.patientId },
      data: {
        status: "WAITING_DOCTOR",
        chiefSummary: "AYUSH Dashavidha Pariksha & Ahara-Vihara intake",
      },
    });

    await logAudit({
      actorRole: auth.staff ? auth.staff.role : "PATIENT",
      actorName: auth.staff ? auth.staff.name : session.patient.fullName,
      action: "AYUSH_ASSESSMENT_SAVED",
      resourceType: "AyushAssessment",
      resourceId: ayush.id,
      patientId: session.patientId,
    });

    return NextResponse.json({ ayush });
  } catch (err) {
    console.error("AYUSH error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Failed to save AYUSH assessment" }, { status: 500 });
  }
}
