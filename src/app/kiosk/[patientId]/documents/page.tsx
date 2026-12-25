import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getPatientSession, getStaffSession } from "@/lib/auth";
import { KioskDocuments } from "@/components/kiosk-documents";

export default async function KioskDocumentsPage({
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

  const [session, documents] = await Promise.all([
    prisma.clinicalSession.findFirst({
      where: { patientId },
      orderBy: { startedAt: "desc" },
      select: { id: true },
    }),
    prisma.uploadedDocument.findMany({
      where: { patientId },
      orderBy: { createdAt: "desc" },
      include: { entities: true },
    }),
  ]);

  return (
    <KioskDocuments
      patient={{ id: patient.id, mrn: patient.mrn, fullName: patient.fullName }}
      sessionId={session?.id ?? null}
      initialDocuments={documents}
    />
  );
}
