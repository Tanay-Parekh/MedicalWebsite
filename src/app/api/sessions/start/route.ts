import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { StartSessionSchema } from "@/lib/validation";
import { requirePatientOrStaff } from "@/lib/auth";
import { INITIAL_GREETING, calculateCompleteness } from "@/lib/ai/interview-engine";
import { isGeminiConfigured } from "@/lib/ai/gemini-adapter";
import type { SupportedLang } from "@/lib/i18n";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = StartSessionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid session start payload" }, { status: 400 });
    }

    const auth = await requirePatientOrStaff(parsed.data.patientId);
    if (auth.error) return auth.error;

    const patient = await prisma.patient.findUnique({
      where: { id: parsed.data.patientId },
    });
    if (!patient) {
      return NextResponse.json({ error: "Patient not found" }, { status: 404 });
    }

    const lang = (parsed.data.language || patient.language || "en") as SupportedLang;

    // Return existing active session if present for the same mode
    const existing = await prisma.clinicalSession.findFirst({
      where: {
        patientId: patient.id,
        mode: parsed.data.mode,
        status: { in: ["ACTIVE", "PAUSED_EMERGENCY"] },
      },
      include: {
        messages: { orderBy: { createdAt: "asc" } },
        historyFields: true,
        alerts: { orderBy: { createdAt: "desc" } },
        ayushAssessment: true,
      },
    });

    if (existing) {
      const comp = calculateCompleteness(existing.historyFields);
      return NextResponse.json({
        session: existing,
        completeness: comp,
        geminiEnabled: isGeminiConfigured(),
      });
    }

    const session = await prisma.clinicalSession.create({
      data: {
        patientId: patient.id,
        mode: parsed.data.mode,
        status: "ACTIVE",
        pathway: "GENERAL",
        currentStep: "chief_complaint",
        completenessScore: 0,
        aiEngineUsed: isGeminiConfigured() ? "GEMINI" : "DETERMINISTIC_ENGINE",
      },
    });

    if (parsed.data.mode === "ALLOPATHIC") {
      await prisma.conversationMessage.create({
        data: {
          sessionId: session.id,
          role: "ASSISTANT",
          content: INITIAL_GREETING.question[lang],
          language: lang,
          inputMode: "TEXT",
          quickOptionsJson: JSON.stringify(INITIAL_GREETING.options[lang]),
        },
      });
    } else {
      await prisma.ayushAssessment.create({
        data: { patientId: patient.id, sessionId: session.id, status: "DRAFT" },
      });
    }

    await prisma.patient.update({
      where: { id: patient.id },
      data: { status: "IN_INTERVIEW", language: lang },
    });

    const fullSession = await prisma.clinicalSession.findUnique({
      where: { id: session.id },
      include: {
        messages: { orderBy: { createdAt: "asc" } },
        historyFields: true,
        alerts: true,
        ayushAssessment: true,
      },
    });

    return NextResponse.json(
      {
        session: fullSession,
        completeness: calculateCompleteness(fullSession?.historyFields ?? []),
        geminiEnabled: isGeminiConfigured(),
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Start session error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Failed to start clinical session" }, { status: 500 });
  }
}
