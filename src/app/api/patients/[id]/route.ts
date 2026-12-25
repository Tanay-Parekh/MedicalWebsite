import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePatientOrStaff } from "@/lib/auth";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const auth = await requirePatientOrStaff(id);
  if (auth.error) return auth.error;

  const patient = await prisma.patient.findUnique({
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
      emergencyAlerts: {
        orderBy: { createdAt: "desc" },
        include: { acknowledgedBy: { select: { name: true, role: true } } },
      },
      reviews: {
        orderBy: { createdAt: "desc" },
        include: { doctor: { select: { name: true, role: true } } },
      },
    },
  });

  if (!patient) return NextResponse.json({ error: "Patient not found" }, { status: 404 });

  const auditLogs = auth.staff
    ? await prisma.auditLog.findMany({
        where: { patientId: id },
        orderBy: { createdAt: "desc" },
        take: 40,
      })
    : [];

  return NextResponse.json({ patient, auditLogs });
}
