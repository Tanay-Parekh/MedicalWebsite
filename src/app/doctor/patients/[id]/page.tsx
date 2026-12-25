import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getStaffSession } from "@/lib/auth";
import { StaffShell } from "@/components/staff-shell";
import { PatientRecordView } from "@/components/patient-record-view";

export default async function PatientRecordPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getStaffSession();
  if (!session) redirect("/login");

  const { id } = await params;

  const [patient, auditLogs, activeAlertCount] = await Promise.all([
    prisma.patient.findUnique({
      where: { id },
      include: {
        consents: { orderBy: { consentedAt: "desc" } },
        sessions: {
          orderBy: { startedAt: "desc" },
          include: {
            messages: { orderBy: { createdAt: "asc" } },
            ayushAssessment: true,
          },
        },
        historyFields: { orderBy: { section: "asc" } },
        documents: {
          orderBy: { createdAt: "desc" },
          include: { entities: { orderBy: { category: "asc" } } },
        },
        timelineEvents: { orderBy: [{ dateKnown: "desc" }, { eventDate: "desc" }] },
        summaries: {
          orderBy: { updatedAt: "desc" },
          include: { reviewedBy: { select: { name: true, role: true } } },
        },
        emergencyAlerts: { orderBy: { createdAt: "desc" } },
        reviews: {
          orderBy: { createdAt: "desc" },
          include: { doctor: { select: { name: true, role: true } } },
        },
      },
    }),
    prisma.auditLog.findMany({
      where: { patientId: id },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
    prisma.emergencyAlert.count({ where: { status: "ACTIVE" } }),
  ]);

  if (!patient) notFound();

  return (
    <StaffShell session={session} alertCount={activeAlertCount}>
      <PatientRecordView
        initialPatient={patient as never}
        initialAuditLogs={auditLogs}
      />
    </StaffShell>
  );
}
