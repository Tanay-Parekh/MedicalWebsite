import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AlertActionSchema } from "@/lib/validation";
import { requireStaff } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session: staff, error } = await requireStaff(["DOCTOR", "ADMIN", "TRIAGE"]);
  if (error || !staff) return error!;

  const { id } = await params;
  const alert = await prisma.emergencyAlert.findUnique({ where: { id } });
  if (!alert) return NextResponse.json({ error: "Alert not found" }, { status: 404 });

  const body = await request.json();
  const parsed = AlertActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid alert update" }, { status: 400 });
  }

  const updated = await prisma.emergencyAlert.update({
    where: { id },
    data: {
      status: parsed.data.status,
      staffNote: parsed.data.staffNote ?? alert.staffNote,
      acknowledgedById: staff.userId,
      acknowledgedAt: new Date(),
    },
    include: {
      acknowledgedBy: { select: { name: true, role: true } },
      patient: { select: { id: true, fullName: true, mrn: true } },
    },
  });

  if (parsed.data.status === "RESOLVED") {
    await prisma.patient.update({
      where: { id: alert.patientId },
      data: { status: "IN_CONSULTATION", priority: "URGENT" },
    });
  }

  await logAudit({
    actorId: staff.userId,
    actorRole: staff.role,
    actorName: staff.name,
    action: `ALERT_${parsed.data.status}`,
    resourceType: "EmergencyAlert",
    resourceId: alert.id,
    patientId: alert.patientId,
    details: { staffNote: parsed.data.staffNote ?? undefined },
  });

  return NextResponse.json({ alert: updated });
}
