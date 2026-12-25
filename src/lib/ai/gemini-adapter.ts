import { AiInterviewTurnOutputSchema, OcrExtractionResultSchema } from "../validation";
import type { SupportedLang } from "../i18n";
import { processDeterministicTurn, type ClinicalPathway } from "./interview-engine";
import { z } from "zod";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.0-flash";

export function isGeminiConfigured(): boolean {
  return Boolean(GEMINI_API_KEY && GEMINI_API_KEY.trim().length > 10);
}

export async function runAdaptiveInterviewTurn(params: {
  pathway: ClinicalPathway;
  currentStepId: string;
  userAnswer: string;
  language: SupportedLang;
  conversationHistory: { role: string; content: string }[];
  existingFields: { section: string; fieldKey: string; label: string; value: string }[];
}): Promise<{
  data: z.infer<typeof AiInterviewTurnOutputSchema>;
  engineUsed: "GEMINI" | "DETERMINISTIC_ENGINE";
}> {
  if (!isGeminiConfigured()) {
    const det = processDeterministicTurn({
      pathway: params.pathway,
      currentStepId: params.currentStepId,
      userAnswer: params.userAnswer,
      language: params.language,
    });
    return {
      data: AiInterviewTurnOutputSchema.parse(det),
      engineUsed: "DETERMINISTIC_ENGINE",
    };
  }

  try {
    const sysPrompt = `You are CareBridge, a safe clinical history-taking assistant for Indian hospital OPDs.
RULES:
- NEVER diagnose diseases or prescribe treatments or medicines.
- Ask ONE clear, empathetic, adaptive clinical history question at a time in language code "${params.language}" (en=English, hi=Hindi, gu=Gujarati).
- Follow SOCRATES for chest pain, abdominal-pain pathway for stomach pain, headache pathway for headache, respiratory pathway for cough/fever.
- Track sections: chiefComplaint, hpi, pmh, psh, medications, allergies, familyHistory, personalHistory, ros.
- NEVER fabricate missing information.
- Respond ONLY with valid JSON matching:
{"assistantMessage":"string","quickOptions":["string"],"detectedPathway":"CHEST_PAIN|ABDOMINAL_PAIN|RESPIRATORY|HEADACHE|GENERAL","nextStep":"string","extractedFields":[{"section":"chiefComplaint|hpi|pmh|psh|medications|allergies|familyHistory|personalHistory|ros","fieldKey":"string","label":"string","value":"string","status":"NEEDS_REVIEW|CLARIFICATION_NEEDED"}],"isComplete":false}`;

    const historyText = params.conversationHistory
      .slice(-10)
      .map((m) => `${m.role}: ${m.content}`)
      .join("\n");

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(
        GEMINI_API_KEY!
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: `${sysPrompt}\n\nCurrent pathway: ${params.pathway}\nCaptured fields: ${JSON.stringify(
                    params.existingFields
                  )}\nConversation:\n${historyText}\nPATIENT: ${params.userAnswer}`,
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.2,
          },
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`Gemini HTTP ${response.status}`);
    }

    const json = await response.json();
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) throw new Error("Empty Gemini output");
    const parsed = AiInterviewTurnOutputSchema.parse(JSON.parse(rawText));
    return { data: parsed, engineUsed: "GEMINI" };
  } catch (err) {
    console.warn(
      "Gemini unavailable, falling back to deterministic engine:",
      err instanceof Error ? err.message : "unknown"
    );
    const det = processDeterministicTurn({
      pathway: params.pathway,
      currentStepId: params.currentStepId,
      userAnswer: params.userAnswer,
      language: params.language,
    });
    return {
      data: AiInterviewTurnOutputSchema.parse(det),
      engineUsed: "DETERMINISTIC_ENGINE",
    };
  }
}

export async function runGeminiDocumentOcr(params: {
  base64Data: string;
  mimeType: string;
  docType: "PRESCRIPTION" | "LAB_REPORT" | "DISCHARGE_SUMMARY";
}): Promise<z.infer<typeof OcrExtractionResultSchema> | null> {
  if (!isGeminiConfigured()) return null;

  try {
    const prompt = `Extract ONLY clearly readable text and medical entities from this ${params.docType}.
DO NOT guess or invent unreadable medicine names, dosages, or lab values. If something is unclear, omit it or mark confidence low.
Return strict JSON:
{"docType":"${params.docType}","patientNameFound":string|null,"docDate":string|null,"rawText":"string","entities":[{"category":"DIAGNOSIS|MEDICATION|LAB_TEST|PROCEDURE|HEADER","name":"string","value":"string","dosage":string|null,"frequency":string|null,"unit":string|null,"referenceRange":string|null,"confidence":number|null}]}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(
        GEMINI_API_KEY!
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                { text: prompt },
                {
                  inline_data: {
                    mime_type: params.mimeType,
                    data: params.base64Data,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.1,
          },
        }),
      }
    );

    if (!response.ok) return null;
    const json = await response.json();
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;
    return OcrExtractionResultSchema.parse(JSON.parse(rawText));
  } catch {
    return null;
  }
}
