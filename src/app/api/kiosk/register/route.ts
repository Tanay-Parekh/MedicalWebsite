import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PatientRegistrationSchema } from "@/lib/validation";
import { createPatientToken, setPatientCookie } from "@/lib/auth";
import { generateMrn } from "@/lib/utils";
import { logAudit } from "@/lib/audit";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = PatientRegistrationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const count = await prisma.patient.count();
    let mrn = generateMrn(count + 1);
    const exists = await prisma.patient.findUnique({ where: { mrn } });
    if (exists) mrn = generateMrn(count + 100 + Math.floor(Math.random() * 800));

    const patient = await prisma.patient.create({
      data: {
        mrn,
        fullName: data.fullName,
        age: data.age,
        dateOfBirth: data.dateOfBirth || null,
        gender: data.gender,
        mobile: data.mobile,
        abhaId: data.abhaId || null,
        isNewPatient: data.isNewPatient,
        language: data.language,
        kioskId: data.kioskId || "KIOSK-01",
        status: "CHECKED_IN",
        priority: "ROUTINE",
      },
    });

    await prisma.kioskDevice
      .update({
        where: { code: patient.kioskId || "KIOSK-01" },
        data: { sessionsToday: { increment: 1 }, lastHeartbeat: new Date() },
      })
      .catch(() => null);

    await logAudit({
      actorRole: "PATIENT",
      actorName: patient.fullName,
      action: "PATIENT_REGISTERED",
      resourceType: "Patient",
      resourceId: patient.id,
      patientId: patient.id,
      details: { language: patient.language, isNewPatient: patient.isNewPatient },
    });

    const token = await createPatientToken({
      patientId: patient.id,
      mrn: patient.mrn,
      fullName: patient.fullName,
      language: patient.language as "en" | "hi" | "gu",
    });

    const res = NextResponse.json({ patient }, { status: 201 });
    setPatientCookie(res, token);
    return res;
  } catch (err) {
    console.error("Registration error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Failed to register patient" }, { status: 500 });
  }
}
