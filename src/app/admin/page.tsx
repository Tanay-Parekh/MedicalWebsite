import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getStaffSession } from "@/lib/auth";
import { StaffShell } from "@/components/staff-shell";
import { AdminDashboard } from "@/components/admin-dashboard";

export default async function AdminPage() {
  const session = await getStaffSession();
  if (!session) redirect("/login");
  if (session.role !== "ADMIN") redirect("/doctor");

  const [patients, sessions, alerts, kiosks, recentLogs] = await Promise.all([
    prisma.patient.findMany({ select: { status: true, language: true, kioskId: true } }),
    prisma.clinicalSession.findMany({ select: { pathway: true, durationSeconds: true, status: true } }),
    prisma.emergencyAlert.findMany({ select: { status: true } }),
    prisma.kioskDevice.findMany({ orderBy: { code: "asc" } }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 15 }),
  ]);

  const durations = sessions
    .map((s) => s.durationSeconds)
    .filter((d): d is number => typeof d === "number" && d > 0);
  const avgIntakeSeconds =
    durations.length > 0 ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : 0;

  const activeSessions = sessions.filter((s) => s.status === "ACTIVE").length;

  const kioskPatientCounts: Record<string, number> = {};
  for (const p of patients) {
    if (p.kioskId) kioskPatientCounts[p.kioskId] = (kioskPatientCounts[p.kioskId] || 0) + 1;
  }

  const pathwayCounts: Record<string, number> = {};
  for (const s of sessions) {
    pathwayCounts[s.pathway] = (pathwayCounts[s.pathway] || 0) + 1;
  }

  const langCounts: Record<string, number> = { en: 0, hi: 0, gu: 0 };
  for (const p of patients) langCounts[p.language] = (langCounts[p.language] || 0) + 1;

  const activeAlerts = alerts.filter((a) => a.status === "ACTIVE").length;

  return (
    <StaffShell session={session} alertCount={activeAlerts}>
      <AdminDashboard
        data={{
          kpis: {
            totalRegistrations: patients.length,
            activeSessions,
            waitingPatients: patients.filter((p) =>
              ["WAITING_DOCTOR", "IN_INTERVIEW", "CHECKED_IN", "EMERGENCY"].includes(p.status)
            ).length,
            completedConsultations: patients.filter((p) => p.status === "COMPLETED").length,
            avgIntakeSeconds,
            activeAlerts,
            totalAlerts: alerts.length,
          },
          kiosks: kiosks.map((k) => ({
            ...k,
            dbPatientsCount: kioskPatientCounts[k.code] || 0,
          })),
          pathwayData: Object.entries(pathwayCounts).map(([name, count]) => ({
            name: name.replace("_", " "),
            count,
          })),
          languageData: [
            { name: "English", count: langCounts.en || 0 },
            { name: "Hindi", count: langCounts.hi || 0 },
            { name: "Gujarati", count: langCounts.gu || 0 },
          ],
          recentLogs,
        }}
      />
    </StaffShell>
  );
}
