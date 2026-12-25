import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getPatientSession, getStaffSession } from "@/lib/auth";
import { INITIAL_GREETING, calculateCompleteness } from "@/lib/ai/interview-engine";
import { isGeminiConfigured } from "@/lib/ai/gemini-adapter";
import { KioskInterview } from "@/components/kiosk-interview";
import type { SupportedLang } from "@/lib/i18n";

export default async function KioskInterviewPage({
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

  const patient = await prisma.patient.findUnique({ where: { id: patientId } });
  if (!patient) redirect("/kiosk");

  let session = await prisma.clinicalSession.findFirst({
    where: { patientId, mode: "ALLOPATHIC" },
    orderBy: { startedAt: "desc" },
    include: {
      messages: { orderBy: { createdAt: "asc" } },
      historyFields: true,
      alerts: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!session) {
    const lang = (["en", "hi", "gu"].includes(patient.language) ? patient.language : "en") as SupportedLang;
    const created = await prisma.clinicalSession.create({
      data: {
        patientId,
        mode: "ALLOPATHIC",
        status: "ACTIVE",
        pathway: "GENERAL",
        currentStep: "chief_complaint",
        aiEngineUsed: isGeminiConfigured() ? "GEMINI" : "DETERMINISTIC_ENGINE",
      },
    });
    await prisma.conversationMessage.create({
      data: {
        sessionId: created.id,
        role: "ASSISTANT",
        content: INITIAL_GREETING.question[lang],
        language: lang,
        inputMode: "TEXT",
        quickOptionsJson: JSON.stringify(INITIAL_GREETING.options[lang]),
      },
    });
    session = await prisma.clinicalSession.findUnique({
      where: { id: created.id },
      include: {
        messages: { orderBy: { createdAt: "asc" } },
        historyFields: true,
        alerts: { orderBy: { createdAt: "desc" } },
      },
    });
  }

  const completeness = calculateCompleteness(session!.historyFields);

  return (
    <KioskInterview
      patient={{
        id: patient.id,
        mrn: patient.mrn,
        fullName: patient.fullName,
        language: patient.language,
      }}
      initialSession={{
        id: session!.id,
        status: session!.status,
        pathway: session!.pathway,
        completenessScore: session!.completenessScore,
        aiEngineUsed: session!.aiEngineUsed,
        messages: session!.messages,
        historyFields: session!.historyFields,
        alerts: session!.alerts,
      }}
      initialCompleteness={completeness}
      geminiEnabled={isGeminiConfigured()}
    />
  );
}
