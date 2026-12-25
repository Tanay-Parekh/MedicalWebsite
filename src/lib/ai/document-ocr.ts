import { evaluateLabAbnormality } from "../utils";
import { OcrExtractionResultSchema } from "../validation";
import { runGeminiDocumentOcr } from "./gemini-adapter";
import { z } from "zod";

export type OcrOutput = z.infer<typeof OcrExtractionResultSchema>;

export type ProcessedEntity = OcrOutput["entities"][number] & {
  isAbnormal: boolean | null;
};

export const SAMPLE_DOCUMENTS_LIBRARY: Record<
  "sample_prescription" | "sample_lab_report" | "sample_discharge",
  {
    title: string;
    fileName: string;
    docType: "PRESCRIPTION" | "LAB_REPORT" | "DISCHARGE_SUMMARY";
    extraction: OcrOutput;
  }
> = {
  sample_prescription: {
    title: "Sample OPD Prescription (Demo)",
    fileName: "sample-prescription.svg",
    docType: "PRESCRIPTION",
    extraction: {
      docType: "PRESCRIPTION",
      patientNameFound: "Demo Patient",
      docDate: "2026-10-14",
      rawText:
        "City Care Clinic (DEMO DOCUMENT)\nDate: 14 Oct 2026\nDx: Type 2 Diabetes Mellitus, Essential Hypertension\nRx:\n1. Tab Metformin 500 mg — 1-0-1 after meals\n2. Tab Telmisartan 40 mg — 1-0-0 morning\n3. Tab Atorvastatin 10 mg — 0-0-1 at night\n4. [Handwritten line unclear — manual verification required]",
      entities: [
        {
          category: "DIAGNOSIS",
          name: "Diagnosis",
          value: "Type 2 Diabetes Mellitus",
          confidence: 0.94,
        },
        {
          category: "DIAGNOSIS",
          name: "Diagnosis",
          value: "Essential Hypertension",
          confidence: 0.91,
        },
        {
          category: "MEDICATION",
          name: "Metformin",
          value: "Tab Metformin",
          dosage: "500 mg",
          frequency: "BD (twice daily after meals)",
          confidence: 0.96,
        },
        {
          category: "MEDICATION",
          name: "Telmisartan",
          value: "Tab Telmisartan",
          dosage: "40 mg",
          frequency: "OD (morning)",
          confidence: 0.92,
        },
        {
          category: "MEDICATION",
          name: "Atorvastatin",
          value: "Tab Atorvastatin",
          dosage: "10 mg",
          frequency: "HS (at night)",
          confidence: 0.78,
        },
      ],
    },
  },
  sample_lab_report: {
    title: "Sample Pathology Lab Report (Demo)",
    fileName: "sample-lab-report.svg",
    docType: "LAB_REPORT",
    extraction: {
      docType: "LAB_REPORT",
      patientNameFound: "Demo Patient",
      docDate: "2026-11-28",
      rawText:
        "Apollo-Style Demo Diagnostics (SYNTHETIC SAMPLE)\nReport Date: 28 Nov 2026\nHbA1c: 8.4 % (Ref: 4.0 - 5.6)\nFasting Blood Glucose: 164 mg/dL (Ref: 70 - 100)\nLDL Cholesterol: 158 mg/dL (Ref: < 100)\nSerum Creatinine: 0.9 mg/dL (Ref: 0.7 - 1.3)\nHemoglobin: 13.4 g/dL (Ref: 13.0 - 17.0)",
      entities: [
        {
          category: "LAB_TEST",
          name: "HbA1c",
          value: "8.4",
          unit: "%",
          referenceRange: "4.0 - 5.6",
          confidence: 0.97,
        },
        {
          category: "LAB_TEST",
          name: "Fasting Blood Glucose",
          value: "164",
          unit: "mg/dL",
          referenceRange: "70 - 100",
          confidence: 0.96,
        },
        {
          category: "LAB_TEST",
          name: "LDL Cholesterol",
          value: "158",
          unit: "mg/dL",
          referenceRange: "< 100",
          confidence: 0.93,
        },
        {
          category: "LAB_TEST",
          name: "Serum Creatinine",
          value: "0.9",
          unit: "mg/dL",
          referenceRange: "0.7 - 1.3",
          confidence: 0.95,
        },
        {
          category: "LAB_TEST",
          name: "Hemoglobin",
          value: "13.4",
          unit: "g/dL",
          referenceRange: "13.0 - 17.0",
          confidence: 0.94,
        },
      ],
    },
  },
  sample_discharge: {
    title: "Sample Hospital Discharge Summary (Demo)",
    fileName: "sample-discharge-summary.svg",
    docType: "DISCHARGE_SUMMARY",
    extraction: {
      docType: "DISCHARGE_SUMMARY",
      patientNameFound: "Demo Patient",
      docDate: "2024-06-19",
      rawText:
        "Sahyadri Demo Multi-Specialty Hospital\nDischarge Date: 19 Jun 2024\nPrimary Diagnosis: Acute Gastroenteritis with Mild Dehydration\nProcedure: IV Fluid Resuscitation\nDischarge Advice: Oral Rehydration, Soft Diet, Follow-up in OPD after 7 days.",
      entities: [
        {
          category: "DIAGNOSIS",
          name: "Primary Diagnosis",
          value: "Acute Gastroenteritis with Mild Dehydration",
          confidence: 0.93,
        },
        {
          category: "PROCEDURE",
          name: "Hospital Procedure",
          value: "IV Fluid Resuscitation",
          confidence: 0.89,
        },
        {
          category: "MEDICATION",
          name: "ORS Sachet",
          value: "Oral Rehydration Salts",
          dosage: "200 mL",
          frequency: "After each loose stool",
          confidence: 0.84,
        },
      ],
    },
  },
};

export async function extractDocumentEntities(params: {
  buffer?: Buffer;
  mimeType: string;
  docType: "PRESCRIPTION" | "LAB_REPORT" | "DISCHARGE_SUMMARY";
  fileName: string;
  sampleKey?: keyof typeof SAMPLE_DOCUMENTS_LIBRARY;
}): Promise<{
  extraction: OcrOutput;
  entitiesWithFlags: ProcessedEntity[];
  ocrMode: "GEMINI" | "DEMO_OCR";
}> {
  // 1. If user chose a built-in demo sample document
  if (params.sampleKey && SAMPLE_DOCUMENTS_LIBRARY[params.sampleKey]) {
    const ext = SAMPLE_DOCUMENTS_LIBRARY[params.sampleKey].extraction;
    return {
      extraction: ext,
      entitiesWithFlags: ext.entities.map((e) => ({
        ...e,
        isAbnormal:
          e.category === "LAB_TEST"
            ? evaluateLabAbnormality(e.value, e.unit, e.referenceRange)
            : null,
      })),
      ocrMode: "DEMO_OCR",
    };
  }

  // 2. Try live Gemini Multimodal OCR when API key is configured
  if (params.buffer) {
    const geminiResult = await runGeminiDocumentOcr({
      base64Data: params.buffer.toString("base64"),
      mimeType: params.mimeType,
      docType: params.docType,
    });
    if (geminiResult) {
      return {
        extraction: geminiResult,
        entitiesWithFlags: geminiResult.entities.map((e) => ({
          ...e,
          isAbnormal:
            e.category === "LAB_TEST"
              ? evaluateLabAbnormality(e.value, e.unit, e.referenceRange)
              : null,
        })),
        ocrMode: "GEMINI",
      };
    }
  }

  // 3. Honest Demo Fallback: never invent medicine names or lab values from arbitrary uploads
  const fallback: OcrOutput = {
    docType: params.docType,
    patientNameFound: null,
    docDate: null,
    rawText: `[DEMO OCR FALLBACK]\nFile uploaded: ${params.fileName}\nLive GEMINI_API_KEY is not configured. No medicine names or lab values have been fabricated.\nPlease review the original uploaded document manually and add/verify structured entries below, or try one of the built-in sample documents to test automated extraction.`,
    entities: [
      {
        category: "HEADER",
        name: "Document Review Required",
        value: `Manual verification required for ${params.fileName} (OCR demo fallback)`,
        confidence: null,
      },
    ],
  };

  return {
    extraction: fallback,
    entitiesWithFlags: fallback.entities.map((e) => ({ ...e, isAbnormal: null })),
    ocrMode: "DEMO_OCR",
  };
}
