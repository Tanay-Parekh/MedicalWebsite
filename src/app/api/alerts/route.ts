import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";

export async function GET() {
  const { error } = await requireStaff(["DOCTOR", "ADMIN", "TRIAGE"]);
  if (error) return error;

  const alerts = await prisma.emergencyAlert.findMany({
    include: {
      patient: { select: { id: true, fullName: true, mrn: true, age: true, gender: true, kioskId: true } },
      acknowledgedBy: { select: { name: true, role: true } },
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ alerts });
}
