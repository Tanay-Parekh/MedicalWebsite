import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";

export async function GET() {
  const { error } = await requireStaff(["ADMIN"]);
  if (error) return error;

  const [patients, sessions, alerts, kiosks, recentLogs] = await Promise.all([
    prisma.patient.findMany({ select: { status: true, priority: true, language: true, kioskId: true, registeredAt: true } }),
    prisma.clinicalSession.findMany({ select: { mode: true, pathway: true, durationSeconds: true, status: true } }),
    prisma.emergencyAlert.findMany({ select: { severity: true, status: true, ruleCode: true } }),
    prisma.kioskDevice.findMany({ orderBy: { code: "asc" } }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
  ]);

  const durations = sessions
    .map((s) => s.durationSeconds)
    .filter((d): d is number => typeof d === "number" && d > 0);
  const avgIntakeSec =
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

  const languageCounts: Record<string, number> = { en: 0, hi: 0, gu: 0 };
  for (const p of patients) {
    languageCounts[p.language] = (languageCounts[p.language] || 0) + 1;
  }

  const alertRuleCounts: Record<string, number> = {};
  for (const a of alerts) {
    alertRuleCounts[a.ruleCode] = (alertRuleCounts[a.ruleCode] || 0) + 1;
  }

  return NextResponse.json({
    kpis: {
      totalRegistrations: patients.length,
      activeSessions,
      waitingPatients: patients.filter((p) =>
        ["WAITING_DOCTOR", "IN_INTERVIEW", "CHECKED_IN", "EMERGENCY"].includes(p.status)
      ).length,
      completedConsultations: patients.filter((p) => p.status === "COMPLETED").length,
      avgIntakeSeconds: avgIntakeSec,
      activeAlerts: alerts.filter((a) => a.status === "ACTIVE").length,
      totalAlerts: alerts.length,
    },
    kiosks: kiosks.map((k) => ({ ...k, dbPatientsCount: kioskPatientCounts[k.code] || 0 })),
    pathwayData: Object.entries(pathwayCounts).map(([name, count]) => ({
      name: name.replace("_", " "),
      count,
    })),
    languageData: [
      { name: "English", count: languageCounts.en || 0 },
      { name: "Hindi", count: languageCounts.hi || 0 },
      { name: "Gujarati", count: languageCounts.gu || 0 },
    ],
    alertData: Object.entries(alertRuleCounts).map(([rule, count]) => ({ rule, count })),
    recentLogs,
  });
}
