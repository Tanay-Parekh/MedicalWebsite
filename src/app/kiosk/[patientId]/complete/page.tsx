import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, CheckCircle2, FileUp, Home, Stethoscope } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getPatientSession, getStaffSession } from "@/lib/auth";
import { BrandLogo } from "@/components/brand-logo";
import { DemoBanner } from "@/components/demo-banner";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function KioskCompletePage({
  params,
}: {
  params: Promise<{ patientId: string }>;
}) {
  const { patientId } = await params;
  const staff = await getStaffSession();
  const patientSession = await getPatientSession();

  if (!staff && patientSession?.patientId !== patientId) {
    redirect("/kiosk");
  }

  const patient = await prisma.patient.findUnique({
    where: { id: patientId },
    include: {
      emergencyAlerts: { where: { status: "ACTIVE" } },
      sessions: { orderBy: { startedAt: "desc" }, take: 1 },
      _count: { select: { documents: true } },
    },
  });

  if (!patient) redirect("/kiosk");

  const isEmergency = patient.status === "EMERGENCY" || patient.emergencyAlerts.length > 0;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <DemoBanner compact />
      <header className="bg-white border-b border-slate-200 px-6 h-16 flex items-center justify-between">
        <BrandLogo href="/" size="sm" />
        <Link href="/" className="text-sm font-medium text-slate-600 hover:text-navy-800">
          Return to Home
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <Card className="max-w-xl w-full shadow-elevated overflow-hidden">
          <div className={isEmergency ? "h-2 bg-red-600" : "h-2 bg-teal-600"} />
          <CardContent className="p-8 text-center space-y-5">
            <div
              className={
                isEmergency
                  ? "w-16 h-16 rounded-full bg-red-50 text-red-600 border border-red-200 flex items-center justify-center mx-auto"
                  : "w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto"
              }
            >
              {isEmergency ? (
                <AlertTriangle className="w-8 h-8" />
              ) : (
                <CheckCircle2 className="w-8 h-8" />
              )}
            </div>

            <div>
              <Badge variant={isEmergency ? "danger" : "teal"} className="mb-3">
                {isEmergency ? "PRIORITY TRIAGE ALERT" : "CHECK-IN COMPLETE"}
              </Badge>
              <h1 className="text-2xl font-bold text-navy-900">
                {isEmergency
                  ? "Please Wait for Immediate Triage"
                  : "Thank You — You Are Checked In"}
              </h1>
              <p className="text-sm text-slate-600 mt-2">
                {isEmergency
                  ? "A high-priority clinical alert has been sent to the triage nurse and physician dashboard."
                  : "Your structured draft summary has been shared with the treating OPD team for review."}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 grid grid-cols-2 gap-4 text-left text-sm">
              <div>
                <div className="text-xs text-slate-500 uppercase font-semibold">Queue Token</div>
                <div className="text-lg font-mono font-bold text-navy-900">{patient.mrn}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500 uppercase font-semibold">Patient Name</div>
                <div className="font-semibold text-navy-900">{patient.fullName}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500 uppercase font-semibold">Completeness</div>
                <div className="font-semibold text-teal-700">
                  {patient.sessions[0]?.completenessScore ?? 0}%
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 uppercase font-semibold">Documents</div>
                <div className="font-semibold text-navy-900">{patient._count.documents} attached</div>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              {!isEmergency && (
                <Link
                  href={`/kiosk/${patient.id}/documents`}
                  className="inline-flex items-center gap-2 h-11 px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-navy-800 hover:bg-slate-50"
                >
                  <FileUp className="w-4 h-4 text-teal-600" />
                  Add Documents
                </Link>
              )}
              <Link
                href="/"
                className="inline-flex items-center gap-2 h-11 px-5 rounded-lg bg-navy-800 text-white text-sm font-semibold hover:bg-navy-700"
              >
                <Home className="w-4 h-4" />
                Finish &amp; Reset Kiosk
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 h-11 px-4 rounded-lg bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700"
              >
                <Stethoscope className="w-4 h-4" />
                Open Doctor Portal
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
