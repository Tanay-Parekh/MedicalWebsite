import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ConsentSchema } from "@/lib/validation";
import { requirePatientOrStaff } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = ConsentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid consent payload" }, { status: 400 });
    }

    const auth = await requirePatientOrStaff(parsed.data.patientId);
    if (auth.error) return auth.error;

    const consent = await prisma.consentRecord.create({
      data: {
        patientId: parsed.data.patientId,
        language: parsed.data.language,
        dataCollection: parsed.data.dataCollection,
        purposeProcessing: parsed.data.purposeProcessing,
        historyRecording: parsed.data.historyRecording,
        documentProcessing: parsed.data.documentProcessing,
        hospitalSharing: parsed.data.hospitalSharing,
        status: parsed.data.status,
        audioPlayed: parsed.data.audioPlayed,
      },
    });

    await prisma.patient.update({
      where: { id: parsed.data.patientId },
      data: { language: parsed.data.language },
    });

    await logAudit({
      actorRole: auth.staff ? auth.staff.role : "PATIENT",
      actorName: auth.staff ? auth.staff.name : auth.patient?.fullName || "Patient",
      action: parsed.data.status === "ACCEPTED" ? "CONSENT_ACCEPTED" : "CONSENT_DECLINED",
      resourceType: "ConsentRecord",
      resourceId: consent.id,
      patientId: parsed.data.patientId,
      details: { language: parsed.data.language, audioPlayed: parsed.data.audioPlayed },
    });

    return NextResponse.json({ consent }, { status: 201 });
  } catch (err) {
    console.error("Consent error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Failed to record consent" }, { status: 500 });
  }
}
