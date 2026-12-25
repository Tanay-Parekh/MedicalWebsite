import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getStaffSession } from "@/lib/auth";
import { StaffShell } from "@/components/staff-shell";
import { DoctorDashboard } from "@/components/doctor-dashboard";

export default async function DoctorPage() {
  const session = await getStaffSession();
  if (!session) redirect("/login");

  const [patients, activeAlertCount] = await Promise.all([
    prisma.patient.findMany({
      include: {
        sessions: { orderBy: { startedAt: "desc" }, take: 1 },
        summaries: { orderBy: { updatedAt: "desc" }, take: 1, select: { id: true, status: true } },
        emergencyAlerts: {
          where: { status: "ACTIVE" },
          select: { id: true, severity: true, title: true },
        },
        _count: { select: { documents: true } },
      },
      orderBy: { registeredAt: "desc" },
    }),
    prisma.emergencyAlert.count({ where: { status: "ACTIVE" } }),
  ]);

  const rank: Record<string, number> = { EMERGENCY: 0, URGENT: 1, ROUTINE: 2 };
  patients.sort((a, b) => (rank[a.priority] ?? 3) - (rank[b.priority] ?? 3));

  const metrics = {
    totalPatients: patients.length,
    waitingPatients: patients.filter((p) =>
      ["WAITING_DOCTOR", "EMERGENCY", "CHECKED_IN", "IN_INTERVIEW"].includes(p.status)
    ).length,
    completedInterviews: patients.filter((p) => p.sessions[0]?.status === "COMPLETED").length,
    pendingReviews: patients.filter((p) => p.summaries[0]?.status === "DRAFT").length,
    emergencyAlerts: activeAlertCount,
  };

  return (
    <StaffShell session={session} alertCount={activeAlertCount}>
      <DoctorDashboard initialPatients={patients} metrics={metrics} />
    </StaffShell>
  );
}
