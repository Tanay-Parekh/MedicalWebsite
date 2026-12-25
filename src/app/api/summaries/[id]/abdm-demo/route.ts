import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session: staff, error } = await requireStaff(["DOCTOR", "ADMIN"]);
  if (error || !staff) return error!;

  const { id } = await params;
  const summary = await prisma.clinicalSummary.findUnique({ where: { id } });
  if (!summary) return NextResponse.json({ error: "Summary not found" }, { status: 404 });

  const updated = await prisma.clinicalSummary.update({
    where: { id },
    data: {
      abdmSyncStatus: "DEMO_SUBMITTED",
      abdmSyncedAt: new Date(),
    },
  });

  await logAudit({
    actorId: staff.userId,
    actorRole: staff.role,
    actorName: staff.name,
    action: "ABDM_DEMO_BUNDLE_SUBMITTED",
    resourceType: "ClinicalSummary",
    resourceId: summary.id,
    patientId: summary.patientId,
    details: { mode: "DEMO INTEGRATION – NOT CONNECTED TO LIVE ABDM" },
  });

  return NextResponse.json({
    ok: true,
    label: "DEMO INTEGRATION – NOT CONNECTED TO LIVE ABDM",
    transactionId: `DEMO-HIS-${Date.now().toString().slice(-6)}`,
    syncedAt: updated.abdmSyncedAt,
  });
}
