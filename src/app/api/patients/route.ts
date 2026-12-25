import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";

export async function GET(request: Request) {
  const { error } = await requireStaff(["DOCTOR", "ADMIN", "TRIAGE"]);
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() || "";
  const status = searchParams.get("status")?.trim() || "";
  const priority = searchParams.get("priority")?.trim() || "";

  const where: Record<string, unknown> = {};
  if (status && status !== "ALL") where.status = status;
  if (priority && priority !== "ALL") where.priority = priority;
  if (q) {
    where.OR = [
      { fullName: { contains: q } },
      { mrn: { contains: q } },
      { chiefSummary: { contains: q } },
    ];
  }

  const patients = await prisma.patient.findMany({
    where,
    include: {
      sessions: { orderBy: { startedAt: "desc" }, take: 1 },
      summaries: { orderBy: { updatedAt: "desc" }, take: 1, select: { id: true, status: true } },
      emergencyAlerts: { where: { status: "ACTIVE" }, select: { id: true, severity: true, title: true } },
      _count: { select: { documents: true } },
    },
    orderBy: [{ priority: "asc" }, { registeredAt: "desc" }],
  });

  // Sort EMERGENCY first, then URGENT, then ROUTINE
  const rank: Record<string, number> = { EMERGENCY: 0, URGENT: 1, ROUTINE: 2 };
  patients.sort((a, b) => (rank[a.priority] ?? 3) - (rank[b.priority] ?? 3));

  return NextResponse.json({ patients });
}
