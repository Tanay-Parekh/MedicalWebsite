import { z } from "zod";

export const LanguageSchema = z.enum(["en", "hi", "gu"]);

export const PatientRegistrationSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter full name").max(120),
  age: z.coerce.number().int().min(0, "Age must be 0 or above").max(120, "Age must be realistic"),
  dateOfBirth: z.string().trim().max(20).optional().nullable(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]),
  mobile: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{7,15}$/, "Enter a valid demo mobile number"),
  abhaId: z.string().trim().max(40).optional().nullable(),
  isNewPatient: z.boolean().default(true),
  language: LanguageSchema.default("en"),
  kioskId: z.string().trim().max(30).optional().default("KIOSK-01"),
});

export const ConsentSchema = z.object({
  patientId: z.string().min(1),
  language: LanguageSchema.default("en"),
  dataCollection: z.boolean(),
  purposeProcessing: z.boolean(),
  historyRecording: z.boolean(),
  documentProcessing: z.boolean(),
  hospitalSharing: z.boolean(),
  status: z.enum(["ACCEPTED", "DECLINED"]),
  audioPlayed: z.boolean().default(false),
});

export const StartSessionSchema = z.object({
  patientId: z.string().min(1),
  mode: z.enum(["ALLOPATHIC", "AYUSH"]).default("ALLOPATHIC"),
  language: LanguageSchema.optional(),
});

export const ChatMessageInputSchema = z.object({
  content: z.string().trim().min(1).max(2000),
  inputMode: z.enum(["TEXT", "VOICE", "TAP"]).default("TEXT"),
  language: LanguageSchema.optional(),
});

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const AyushAssessmentSchema = z.object({
  prakriti: z.string().max(120).optional().nullable(),
  vikriti: z.string().max(120).optional().nullable(),
  sara: z.string().max(120).optional().nullable(),
  samhanana: z.string().max(120).optional().nullable(),
  pramana: z.string().max(120).optional().nullable(),
  satmya: z.string().max(120).optional().nullable(),
  sattva: z.string().max(120).optional().nullable(),
  aharaShakti: z.string().max(120).optional().nullable(),
  vyayamaShakti: z.string().max(120).optional().nullable(),
  vaya: z.string().max(120).optional().nullable(),
  aharaNotes: z.string().max(1000).optional().nullable(),
  viharaNotes: z.string().max(1000).optional().nullable(),
  status: z.enum(["DRAFT", "COMPLETED", "REVIEWED"]).default("COMPLETED"),
});

export const SummaryActionSchema = z.object({
  action: z.enum([
    "REVIEWED",
    "EDITED",
    "APPROVED",
    "REJECTED",
    "RETURNED_CLARIFICATION",
    "CONSULTATION_COMPLETED",
  ]),
  notes: z.string().max(1500).optional().nullable(),
  sections: z
    .array(
      z.object({
        key: z.string(),
        title: z.string(),
        content: z.string(),
        source: z.enum(["PATIENT", "DOCUMENT", "CLINICIAN", "NOT_PROVIDED"]),
        sourceRef: z.string().optional().nullable(),
        verificationStatus: z.enum(["VERIFIED", "NEEDS_REVIEW", "NOT_PROVIDED"]),
      })
    )
    .optional(),
});

export const EntityVerifySchema = z.object({
  value: z.string().trim().min(1).max(500).optional(),
  dosage: z.string().max(100).optional().nullable(),
  frequency: z.string().max(100).optional().nullable(),
  unit: z.string().max(50).optional().nullable(),
  referenceRange: z.string().max(100).optional().nullable(),
  verificationStatus: z.enum(["NEEDS_REVIEW", "VERIFIED", "CORRECTED", "REJECTED"]),
  notes: z.string().max(500).optional().nullable(),
});

export const AlertActionSchema = z.object({
  status: z.enum(["ACKNOWLEDGED", "RESOLVED"]),
  staffNote: z.string().max(1000).optional().nullable(),
});

export const AiInterviewTurnOutputSchema = z.object({
  assistantMessage: z.string().min(1),
  quickOptions: z.array(z.string()).max(6).default([]),
  detectedPathway: z
    .enum(["CHEST_PAIN", "ABDOMINAL_PAIN", "RESPIRATORY", "HEADACHE", "GENERAL"])
    .optional(),
  nextStep: z.string().optional(),
  extractedFields: z
    .array(
      z.object({
        section: z.enum([
          "chiefComplaint",
          "hpi",
          "pmh",
          "psh",
          "medications",
          "allergies",
          "familyHistory",
          "personalHistory",
          "ros",
        ]),
        fieldKey: z.string(),
        label: z.string(),
        value: z.string(),
        status: z
          .enum(["VERIFIED", "NEEDS_REVIEW", "NOT_PROVIDED", "CLARIFICATION_NEEDED"])
          .default("NEEDS_REVIEW"),
      })
    )
    .default([]),
  isComplete: z.boolean().default(false),
});

export const OcrExtractionResultSchema = z.object({
  docType: z.enum(["PRESCRIPTION", "LAB_REPORT", "DISCHARGE_SUMMARY"]),
  patientNameFound: z.string().nullable(),
  docDate: z.string().nullable(),
  rawText: z.string(),
  entities: z.array(
    z.object({
      category: z.enum(["DIAGNOSIS", "MEDICATION", "LAB_TEST", "PROCEDURE", "HEADER"]),
      name: z.string(),
      value: z.string(),
      dosage: z.string().nullable().optional(),
      frequency: z.string().nullable().optional(),
      unit: z.string().nullable().optional(),
      referenceRange: z.string().nullable().optional(),
      confidence: z.number().min(0).max(1).nullable().optional(),
    })
  ),
});
