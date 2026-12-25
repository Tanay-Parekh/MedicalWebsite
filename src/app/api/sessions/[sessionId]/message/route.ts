import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ChatMessageInputSchema } from "@/lib/validation";
import { requirePatientOrStaff } from "@/lib/auth";
import { evaluateRedFlags } from "@/lib/ai/red-flag-engine";
import { runAdaptiveInterviewTurn } from "@/lib/ai/gemini-adapter";
import { calculateCompleteness, type ClinicalPathway } from "@/lib/ai/interview-engine";
import { logAudit } from "@/lib/audit";
import type { SupportedLang } from "@/lib/i18n";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const { sessionId } = await params;
    const session = await prisma.clinicalSession.findUnique({
      where: { id: sessionId },
      include: {
        patient: true,
        messages: { orderBy: { createdAt: "asc" } },
        historyFields: true,
        alerts: true,
      },
    });

    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    const auth = await requirePatientOrStaff(session.patientId);
    if (auth.error) return auth.error;

    if (session.status === "PAUSED_EMERGENCY") {
      return NextResponse.json(
        {
          error: "Session is paused due to an active emergency red-flag alert.",
          emergencyTriggered: true,
          alert: session.alerts[0] || null,
        },
        { status: 409 }
      );
    }

    const body = await request.json();
    const parsed = ChatMessageInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please enter a valid message" }, { status: 400 });
    }

    const lang = (parsed.data.language || session.patient.language || "en") as SupportedLang;
    const userText = parsed.data.content;

    // 1. Persist patient message
    await prisma.conversationMessage.create({
      data: {
        sessionId: session.id,
        role: "PATIENT",
        content: userText,
        language: lang,
        inputMode: parsed.data.inputMode,
      },
    });

    // 2. Run deterministic clinician-reviewed red-flag engine across all patient messages
    const allPatientText = [
      ...session.messages.filter((m) => m.role === "PATIENT").map((m) => m.content),
      userText,
    ].join(" | ");

    const redFlag = evaluateRedFlags(allPatientText);

    if (redFlag) {
      const alert = await prisma.emergencyAlert.create({
        data: {
          patientId: session.patientId,
          sessionId: session.id,
          ruleCode: redFlag.ruleCode,
          severity: redFlag.severity,
          title: redFlag.title,
          triggerSymptomsJson: JSON.stringify(redFlag.triggerSymptoms),
          guidanceMessage: redFlag.guidanceMessage[lang],
          status: "ACTIVE",
        },
      });

      const sysMsg = await prisma.conversationMessage.create({
        data: {
          sessionId: session.id,
          role: "SYSTEM",
          content: `EMERGENCY RED-FLAG TRIGGERED: ${redFlag.guidanceMessage[lang]}`,
          language: lang,
          inputMode: "TEXT",
        },
      });

      await prisma.clinicalSession.update({
        where: { id: session.id },
        data: { status: "PAUSED_EMERGENCY" },
      });

      await prisma.patient.update({
        where: { id: session.patientId },
        data: {
          status: "EMERGENCY",
          priority: "EMERGENCY",
          chiefSummary: userText.slice(0, 140),
        },
      });

      await prisma.medicalTimelineEvent.create({
        data: {
          patientId: session.patientId,
          eventDate: new Date().toISOString().slice(0, 10),
          dateKnown: true,
          eventType: "EMERGENCY_ALERT",
          title: `Red-Flag Alert: ${redFlag.title}`,
          description: `Triggered by symptoms: ${redFlag.triggerSymptoms.join(", ")}`,
          sourceLabel: `Red-Flag Engine (${redFlag.ruleCode})`,
        },
      });

      await logAudit({
        actorRole: "SYSTEM",
        actorName: "Emergency Red-Flag Engine",
        action: "EMERGENCY_ALERT_CREATED",
        resourceType: "EmergencyAlert",
        resourceId: alert.id,
        patientId: session.patientId,
        details: { ruleCode: redFlag.ruleCode, triggers: redFlag.triggerSymptoms },
      });

      const updatedMessages = await prisma.conversationMessage.findMany({
        where: { sessionId: session.id },
        orderBy: { createdAt: "asc" },
      });

      return NextResponse.json({
        emergencyTriggered: true,
        alert,
        systemMessage: sysMsg,
        messages: updatedMessages,
        sessionStatus: "PAUSED_EMERGENCY",
      });
    }

    // 3. Run adaptive AI turn (Gemini or deterministic fallback)
    const { data: turn, engineUsed } = await runAdaptiveInterviewTurn({
      pathway: session.pathway as ClinicalPathway,
      currentStepId: session.currentStep,
      userAnswer: userText,
      language: lang,
      conversationHistory: session.messages.map((m) => ({ role: m.role, content: m.content })),
      existingFields: session.historyFields.map((f) => ({
        section: f.section,
        fieldKey: f.fieldKey,
        label: f.label,
        value: f.value,
      })),
    });

    // 4. Upsert extracted structured clinical fields
    for (const field of turn.extractedFields) {
      await prisma.clinicalHistoryField.upsert({
        where: {
          patientId_section_fieldKey: {
            patientId: session.patientId,
            section: field.section,
            fieldKey: field.fieldKey,
          },
        },
        update: {
          value: field.value,
          label: field.label,
          status: field.status,
          source: "PATIENT",
          sessionId: session.id,
        },
        create: {
          patientId: session.patientId,
          sessionId: session.id,
          section: field.section,
          fieldKey: field.fieldKey,
          label: field.label,
          value: field.value,
          status: field.status,
          source: "PATIENT",
        },
      });
    }

    // Update chief complaint summary on patient card if captured
    const ccField = turn.extractedFields.find((f) => f.section === "chiefComplaint");
    if (ccField) {
      await prisma.patient.update({
        where: { id: session.patientId },
        data: { chiefSummary: ccField.value.slice(0, 140), language: lang },
      });
    }

    // 5. Persist assistant message
    await prisma.conversationMessage.create({
      data: {
        sessionId: session.id,
        role: "ASSISTANT",
        content: turn.assistantMessage,
        language: lang,
        inputMode: "TEXT",
        quickOptionsJson: JSON.stringify(turn.quickOptions || []),
        structuredPatchJson: JSON.stringify(turn.extractedFields || []),
      },
    });

    const allFields = await prisma.clinicalHistoryField.findMany({
      where: { patientId: session.patientId },
    });
    const completeness = calculateCompleteness(allFields);

    const newStatus = turn.isComplete ? "COMPLETED" : "ACTIVE";
    const durationSeconds = Math.max(
      1,
      Math.round((Date.now() - session.startedAt.getTime()) / 1000)
    );

    const updatedSession = await prisma.clinicalSession.update({
      where: { id: session.id },
      data: {
        pathway: turn.detectedPathway || session.pathway,
        currentStep: turn.nextStep || session.currentStep,
        completenessScore: completeness.score,
        aiEngineUsed: engineUsed,
        status: newStatus,
        completedAt: turn.isComplete ? new Date() : null,
        durationSeconds,
      },
    });

    const updatedMessages = await prisma.conversationMessage.findMany({
      where: { sessionId: session.id },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({
      emergencyTriggered: false,
      session: updatedSession,
      messages: updatedMessages,
      historyFields: allFields,
      completeness,
      isComplete: turn.isComplete,
      engineUsed,
    });
  } catch (err) {
    console.error("Chat turn error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Failed to process answer" }, { status: 500 });
  }
}
