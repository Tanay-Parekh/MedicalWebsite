import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getStaffSession } from "@/lib/auth";
import { StaffShell } from "@/components/staff-shell";
import { AlertsConsole } from "@/components/alerts-console";

export default async function AlertsPage() {
  const session = await getStaffSession();
  if (!session) redirect("/login");

  const [alerts, activeCount] = await Promise.all([
    prisma.emergencyAlert.findMany({
      include: {
        patient: {
          select: { id: true, fullName: true, mrn: true, age: true, gender: true, kioskId: true },
        },
        acknowledgedBy: { select: { name: true, role: true } },
      },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    }),
    prisma.emergencyAlert.count({ where: { status: "ACTIVE" } }),
  ]);

  return (
    <StaffShell session={session} alertCount={activeCount}>
      <AlertsConsole initialAlerts={alerts} />
    </StaffShell>
  );
}
