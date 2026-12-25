import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getPatientSession, getStaffSession } from "@/lib/auth";
import { KioskAyush } from "@/components/kiosk-ayush";

export default async function KioskAyushPage({
  params,
}: {
  params: Promise<{ patientId: string }>;
}) {
  const { patientId } = await params;
  const staff = await getStaffSession();
  const patientSession = await getPatientSession();

  if (!staff && patientSession?.patientId !== patientId) {
    redirect("/kiosk");
  }

  const patient = await prisma.patient.findUnique({ where: { id: patientId } });
  if (!patient) redirect("/kiosk");

  let session = await prisma.clinicalSession.findFirst({
    where: { patientId, mode: "AYUSH" },
    orderBy: { startedAt: "desc" },
    include: { ayushAssessment: true },
  });

  if (!session) {
    session = await prisma.clinicalSession.create({
      data: { patientId, mode: "AYUSH", status: "ACTIVE", pathway: "GENERAL" },
      include: { ayushAssessment: true },
    });
  }

  return (
    <KioskAyush
      patient={{ id: patient.id, mrn: patient.mrn, fullName: patient.fullName }}
      sessionId={session.id}
      initialData={
        session.ayushAssessment
          ? {
              prakriti: session.ayushAssessment.prakriti,
              vikriti: session.ayushAssessment.vikriti,
              sara: session.ayushAssessment.sara,
              samhanana: session.ayushAssessment.samhanana,
              pramana: session.ayushAssessment.pramana,
              satmya: session.ayushAssessment.satmya,
              sattva: session.ayushAssessment.sattva,
              aharaShakti: session.ayushAssessment.aharaShakti,
              vyayamaShakti: session.ayushAssessment.vyayamaShakti,
              vaya: session.ayushAssessment.vaya,
              aharaNotes: session.ayushAssessment.aharaNotes,
              viharaNotes: session.ayushAssessment.viharaNotes,
            }
          : {}
      }
    />
  );
}
