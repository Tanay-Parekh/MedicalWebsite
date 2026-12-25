import bcrypt from "bcryptjs";
import path from "path";
import fs from "fs";
import { prisma } from "./prisma";
import { buildClinicalSummary } from "./ai/summary-generator";
import { buildFhirBundle } from "./ai/fhir-builder";
import { evaluateLabAbnormality } from "./utils";

export async function resetAndSeedDemoData() {
  // Wipe all existing records in safe FK order
  await prisma.auditLog.deleteMany();
  await prisma.doctorReview.deleteMany();
  await prisma.emergencyAlert.deleteMany();
  await prisma.clinicalSummary.deleteMany();
  await prisma.medicalTimelineEvent.deleteMany();
  await prisma.extractedEntity.deleteMany();
  await prisma.uploadedDocument.deleteMany();
  await prisma.ayushAssessment.deleteMany();
  await prisma.clinicalHistoryField.deleteMany();
  await prisma.conversationMessage.deleteMany();
  await prisma.clinicalSession.deleteMany();
  await prisma.consentRecord.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.kioskDevice.deleteMany();
  await prisma.user.deleteMany();

  // Ensure uploads folder exists
  const uploadsDir = path.join(process.cwd(), "storage", "uploads");
  fs.mkdirSync(uploadsDir, { recursive: true });

  // 1. Seed staff users
  const [doctorHash, adminHash, triageHash] = await Promise.all([
    bcrypt.hash("Doctor@123", 10),
    bcrypt.hash("Admin@123", 10),
    bcrypt.hash("Triage@123", 10),
  ]);

  const doctor = await prisma.user.create({
    data: {
      email: "doctor@medikiosk.demo",
      name: "Dr. Priya Deshmukh",
      passwordHash: doctorHash,
      role: "DOCTOR",
      department: "Internal Medicine OPD",
      licenseNo: "MMC-DEMO-2026-019",
    },
  });

  const admin = await prisma.user.create({
    data: {
      email: "admin@medikiosk.demo",
      name: "Rajesh Kulkarni",
      passwordHash: adminHash,
      role: "ADMIN",
      department: "Hospital Operations",
    },
  });

  const triage = await prisma.user.create({
    data: {
      email: "triage@medikiosk.demo",
      name: "Nurse Ananya Nair",
      passwordHash: triageHash,
      role: "TRIAGE",
      department: "OPD Emergency Triage",
    },
  });

  // 2. Seed Kiosk Devices
  await prisma.kioskDevice.createMany({
    data: [
      {
        code: "KIOSK-01",
        name: "OPD Main Lobby Left",
        location: "Ground Floor — Medicine Wing",
        status: "ONLINE",
        sessionsToday: 28,
        avgDurationSec: 235,
      },
      {
        code: "KIOSK-02",
        name: "OPD Main Lobby Right",
        location: "Ground Floor — Medicine Wing",
        status: "BUSY",
        sessionsToday: 31,
        avgDurationSec: 248,
      },
      {
        code: "KIOSK-03",
        name: "Cardiology Waiting Area",
        location: "First Floor — Block B",
        status: "ONLINE",
        sessionsToday: 19,
        avgDurationSec: 215,
      },
      {
        code: "KIOSK-04",
        name: "AYUSH & Wellness Desk",
        location: "Second Floor — Block A",
        status: "ONLINE",
        sessionsToday: 14,
        avgDurationSec: 280,
      },
    ],
  });

  const now = Date.now();
  const minsAgo = (m: number) => new Date(now - m * 60_000);

  // =========================================================================
  // PATIENT 1: Arjun Mehta — Chest pain + breathlessness + CRITICAL alert
  // =========================================================================
  const p1 = await prisma.patient.create({
    data: {
      mrn: "MK-2026-0001",
      fullName: "Arjun Mehta (Demo)",
      age: 58,
      dateOfBirth: "1968-04-12",
      gender: "MALE",
      mobile: "9820000101",
      abhaId: "91-1234-5678-0001",
      isNewPatient: true,
      language: "en",
      status: "EMERGENCY",
      priority: "EMERGENCY",
      chiefSummary: "Substernal chest pressure radiating to left arm with breathlessness",
      kioskId: "KIOSK-03",
      registeredAt: minsAgo(22),
    },
  });

  await prisma.consentRecord.create({
    data: {
      patientId: p1.id,
      language: "en",
      dataCollection: true,
      purposeProcessing: true,
      historyRecording: true,
      documentProcessing: true,
      hospitalSharing: true,
      status: "ACCEPTED",
      audioPlayed: true,
      consentedAt: minsAgo(21),
    },
  });

  const s1 = await prisma.clinicalSession.create({
    data: {
      patientId: p1.id,
      mode: "ALLOPATHIC",
      status: "PAUSED_EMERGENCY",
      pathway: "CHEST_PAIN",
      currentStep: "cp_associated",
      completenessScore: 33,
      aiEngineUsed: "DETERMINISTIC_ENGINE",
      startedAt: minsAgo(20),
      durationSeconds: 118,
    },
  });

  await prisma.conversationMessage.createMany({
    data: [
      {
        sessionId: s1.id,
        role: "ASSISTANT",
        content: "Hello! I am the CareBridge intake assistant. What is the main health problem bringing you to the hospital today?",
        language: "en",
        inputMode: "TEXT",
        createdAt: minsAgo(20),
      },
      {
        sessionId: s1.id,
        role: "PATIENT",
        content: "Chest pain since this morning",
        language: "en",
        inputMode: "TAP",
        createdAt: minsAgo(19),
      },
      {
        sessionId: s1.id,
        role: "ASSISTANT",
        content: "Using the structured chest-pain (SOCRATES) checklist: Where exactly do you feel the chest pain?",
        language: "en",
        inputMode: "TEXT",
        createdAt: minsAgo(19),
      },
      {
        sessionId: s1.id,
        role: "PATIENT",
        content: "Heavy pressure in center of chest, spreading to my left arm with breathlessness and cold sweating",
        language: "en",
        inputMode: "VOICE",
        createdAt: minsAgo(18),
      },
      {
        sessionId: s1.id,
        role: "SYSTEM",
        content: "EMERGENCY RED-FLAG TRIGGERED: Interview paused immediately. Triage team and attending physician notified for urgent human assessment.",
        language: "en",
        inputMode: "TEXT",
        createdAt: minsAgo(18),
      },
    ],
  });

  await prisma.clinicalHistoryField.createMany({
    data: [
      {
        patientId: p1.id,
        sessionId: s1.id,
        section: "chiefComplaint",
        fieldKey: "primary_complaint",
        label: "Chief Complaint",
        value: "Chest pain since morning",
        status: "NEEDS_REVIEW",
        source: "PATIENT",
      },
      {
        patientId: p1.id,
        sessionId: s1.id,
        section: "hpi",
        fieldKey: "location",
        label: "Site / Location (SOCRATES)",
        value: "Center of chest",
        status: "NEEDS_REVIEW",
        source: "PATIENT",
      },
      {
        patientId: p1.id,
        sessionId: s1.id,
        section: "hpi",
        fieldKey: "character",
        label: "Character (SOCRATES)",
        value: "Heavy pressure",
        status: "NEEDS_REVIEW",
        source: "PATIENT",
      },
      {
        patientId: p1.id,
        sessionId: s1.id,
        section: "hpi",
        fieldKey: "radiation",
        label: "Radiation (SOCRATES)",
        value: "Left arm",
        status: "NEEDS_REVIEW",
        source: "PATIENT",
      },
      {
        patientId: p1.id,
        sessionId: s1.id,
        section: "hpi",
        fieldKey: "associated_symptoms",
        label: "Associated Symptoms (SOCRATES)",
        value: "Breathlessness and cold sweating",
        status: "NEEDS_REVIEW",
        source: "PATIENT",
      },
      {
        patientId: p1.id,
        sessionId: s1.id,
        section: "pmh",
        fieldKey: "chronic_conditions",
        label: "Past Medical History",
        value: "Hypertension (self-reported at reception)",
        status: "CLARIFICATION_NEEDED",
        source: "PATIENT",
      },
    ],
  });

  await prisma.emergencyAlert.create({
    data: {
      patientId: p1.id,
      sessionId: s1.id,
      ruleCode: "RF_CARDIAC_DYSPNEA",
      severity: "CRITICAL",
      title: "Chest Pain with Associated Red-Flag Symptoms (Immediate Assessment)",
      triggerSymptomsJson: JSON.stringify(["chest pain", "breathlessness", "left arm", "cold sweat"]),
      guidanceMessage:
        "Chest pain accompanied by breathlessness, sweating, or pain radiating to the left arm/jaw requires immediate human triage assessment. Interview paused. This is not an autonomous diagnosis.",
      status: "ACTIVE",
      createdAt: minsAgo(18),
    },
  });

  await prisma.medicalTimelineEvent.create({
    data: {
      patientId: p1.id,
      eventDate: new Date().toISOString().slice(0, 10),
      dateKnown: true,
      eventType: "EMERGENCY_ALERT",
      title: "Red-Flag Alert: Chest Pain + Breathlessness",
      description: "Flagged by deterministic red-flag rules (RF_CARDIAC_DYSPNEA). Immediate triage escalation active.",
      sourceLabel: "Emergency Red-Flag Engine",
    },
  });

  // =========================================================================
  // PATIENT 2: Meera Patel — Abdominal pain adaptive interview (COMPLETED)
  // =========================================================================
  const p2 = await prisma.patient.create({
    data: {
      mrn: "MK-2026-0002",
      fullName: "Meera Patel (Demo)",
      age: 42,
      dateOfBirth: "1984-09-21",
      gender: "FEMALE",
      mobile: "9820000202",
      abhaId: "91-1234-5678-0002",
      isNewPatient: true,
      language: "gu",
      status: "WAITING_DOCTOR",
      priority: "URGENT",
      chiefSummary: "Epigastric burning pain worsening after spicy meals (1 week)",
      kioskId: "KIOSK-01",
      registeredAt: minsAgo(68),
    },
  });

  await prisma.consentRecord.create({
    data: {
      patientId: p2.id,
      language: "gu",
      dataCollection: true,
      purposeProcessing: true,
      historyRecording: true,
      documentProcessing: true,
      hospitalSharing: true,
      status: "ACCEPTED",
      audioPlayed: true,
      consentedAt: minsAgo(67),
    },
  });

  const s2 = await prisma.clinicalSession.create({
    data: {
      patientId: p2.id,
      mode: "ALLOPATHIC",
      status: "COMPLETED",
      pathway: "ABDOMINAL_PAIN",
      currentStep: "completed",
      completenessScore: 100,
      aiEngineUsed: "DETERMINISTIC_ENGINE",
      startedAt: minsAgo(66),
      completedAt: minsAgo(61),
      durationSeconds: 268,
    },
  });

  await prisma.conversationMessage.createMany({
    data: [
      {
        sessionId: s2.id,
        role: "ASSISTANT",
        content: "નમસ્તે! હું કેરબ્રિજ સહાયક છું. આજે તમે કઈ મુખ્ય આરોગ્ય સમસ્યા માટે હોસ્પિટલ આવ્યા છો?",
        language: "gu",
        inputMode: "TEXT",
        createdAt: minsAgo(66),
      },
      {
        sessionId: s2.id,
        role: "PATIENT",
        content: "પેટમાં દુખાવો (Abdominal pain)",
        language: "gu",
        inputMode: "TAP",
        createdAt: minsAgo(65),
      },
      {
        sessionId: s2.id,
        role: "ASSISTANT",
        content: "બરાબર — પેટ દુખાવા માટે વિશેષ પ્રશ્નો પૂછી રહ્યા છીએ. તમારા પેટના કયા ભાગમાં સૌથી વધુ દુખાવો છે?",
        language: "gu",
        inputMode: "TEXT",
        createdAt: minsAgo(65),
      },
      {
        sessionId: s2.id,
        role: "PATIENT",
        content: "Upper center (epigastric) — burning pain worse after spicy/oily meals",
        language: "en",
        inputMode: "TAP",
        createdAt: minsAgo(64),
      },
    ],
  });

  await prisma.clinicalHistoryField.createMany({
    data: [
      { patientId: p2.id, sessionId: s2.id, section: "chiefComplaint", fieldKey: "primary_complaint", label: "Chief Complaint", value: "Abdominal pain with acidity", status: "NEEDS_REVIEW", source: "PATIENT" },
      { patientId: p2.id, sessionId: s2.id, section: "hpi", fieldKey: "location", label: "Location of Abdominal Pain", value: "Upper center (epigastric)", status: "NEEDS_REVIEW", source: "PATIENT" },
      { patientId: p2.id, sessionId: s2.id, section: "hpi", fieldKey: "onset_duration", label: "Onset & Duration", value: "Over 1 week, worse after meals", status: "NEEDS_REVIEW", source: "PATIENT" },
      { patientId: p2.id, sessionId: s2.id, section: "hpi", fieldKey: "character_and_triggers", label: "Character & Meal Relation", value: "Burning — worse after spicy/oily meals", status: "NEEDS_REVIEW", source: "PATIENT" },
      { patientId: p2.id, sessionId: s2.id, section: "hpi", fieldKey: "associated_symptoms", label: "Associated GI / Urinary Symptoms", value: "Acidity / bloating, mild nausea; no vomiting blood or black stool", status: "NEEDS_REVIEW", source: "PATIENT" },
      { patientId: p2.id, sessionId: s2.id, section: "hpi", fieldKey: "severity", label: "Pain Severity", value: "Moderate (5 / 10)", status: "NEEDS_REVIEW", source: "PATIENT" },
      { patientId: p2.id, sessionId: s2.id, section: "pmh", fieldKey: "chronic_conditions", label: "Past Medical History", value: "Hypothyroidism (since 2022)", status: "NEEDS_REVIEW", source: "PATIENT" },
      { patientId: p2.id, sessionId: s2.id, section: "psh", fieldKey: "past_surgeries", label: "Past Surgical History", value: "No previous surgeries", status: "NEEDS_REVIEW", source: "PATIENT" },
      { patientId: p2.id, sessionId: s2.id, section: "medications", fieldKey: "current_medications", label: "Current Medications", value: "Levothyroxine 50 mcg OD morning; occasional antacid syrup", status: "NEEDS_REVIEW", source: "PATIENT" },
      { patientId: p2.id, sessionId: s2.id, section: "allergies", fieldKey: "drug_food_allergies", label: "Allergies", value: "NSAIDs / Ibuprofen (causes stomach discomfort)", status: "NEEDS_REVIEW", source: "PATIENT" },
      { patientId: p2.id, sessionId: s2.id, section: "familyHistory", fieldKey: "family_conditions", label: "Family History", value: "Mother has Type 2 Diabetes", status: "NEEDS_REVIEW", source: "PATIENT" },
      { patientId: p2.id, sessionId: s2.id, section: "personalHistory", fieldKey: "lifestyle_habits", label: "Personal History", value: "Vegetarian, non-smoker, no alcohol, irregular dinner timings", status: "NEEDS_REVIEW", source: "PATIENT" },
      { patientId: p2.id, sessionId: s2.id, section: "ros", fieldKey: "system_review", label: "Review of Systems", value: "No fever, no weight loss, normal bowel movements", status: "NEEDS_REVIEW", source: "PATIENT" },
    ],
  });

  await prisma.medicalTimelineEvent.create({
    data: {
      patientId: p2.id,
      eventDate: new Date().toISOString().slice(0, 10),
      dateKnown: true,
      eventType: "CURRENT_COMPLAINT",
      title: "OPD Intake: Epigastric Burning Pain",
      description: "Completed adaptive abdominal-pain pathway (100% clinical completeness, Gujarati/English).",
      sourceLabel: "Patient Kiosk Interview",
    },
  });

  // =========================================================================
  // PATIENT 3: Vikram Sharma — Prescriptions, Lab Report, Discharge Summary
  // =========================================================================
  const p3 = await prisma.patient.create({
    data: {
      mrn: "MK-2026-0003",
      fullName: "Vikram Sharma (Demo)",
      age: 64,
      dateOfBirth: "1962-01-18",
      gender: "MALE",
      mobile: "9820000303",
      abhaId: "91-1234-5678-0003",
      isNewPatient: false,
      language: "hi",
      status: "WAITING_DOCTOR",
      priority: "ROUTINE",
      chiefSummary: "Follow-up for Type 2 Diabetes & Hypertension with recent lab reports",
      kioskId: "KIOSK-02",
      registeredAt: minsAgo(115),
    },
  });

  await prisma.consentRecord.create({
    data: {
      patientId: p3.id,
      language: "hi",
      dataCollection: true,
      purposeProcessing: true,
      historyRecording: true,
      documentProcessing: true,
      hospitalSharing: true,
      status: "ACCEPTED",
      audioPlayed: false,
      consentedAt: minsAgo(114),
    },
  });

  const s3 = await prisma.clinicalSession.create({
    data: {
      patientId: p3.id,
      mode: "ALLOPATHIC",
      status: "COMPLETED",
      pathway: "GENERAL",
      currentStep: "completed",
      completenessScore: 89,
      aiEngineUsed: "DETERMINISTIC_ENGINE",
      startedAt: minsAgo(112),
      completedAt: minsAgo(108),
      durationSeconds: 224,
    },
  });

  await prisma.clinicalHistoryField.createMany({
    data: [
      { patientId: p3.id, sessionId: s3.id, section: "chiefComplaint", fieldKey: "primary_complaint", label: "Chief Complaint", value: "Routine diabetes and BP follow-up with new blood tests", status: "VERIFIED", source: "PATIENT" },
      { patientId: p3.id, sessionId: s3.id, section: "hpi", fieldKey: "onset_duration", label: "Onset & Duration", value: "Mild fatigue over last 2 weeks; home fasting sugars 150-170 mg/dL", status: "NEEDS_REVIEW", source: "PATIENT" },
      { patientId: p3.id, sessionId: s3.id, section: "pmh", fieldKey: "chronic_conditions", label: "Past Medical History", value: "Type 2 Diabetes (8 years), Essential Hypertension (6 years)", status: "VERIFIED", source: "PATIENT" },
      { patientId: p3.id, sessionId: s3.id, section: "psh", fieldKey: "past_surgeries", label: "Past Surgical History", value: "No major surgeries; admitted June 2024 for gastroenteritis", status: "NEEDS_REVIEW", source: "PATIENT" },
      { patientId: p3.id, sessionId: s3.id, section: "medications", fieldKey: "current_medications", label: "Current Medications", value: "Taking Metformin, Telmisartan, Atorvastatin (see uploaded prescription)", status: "NEEDS_REVIEW", source: "PATIENT" },
      { patientId: p3.id, sessionId: s3.id, section: "allergies", fieldKey: "drug_food_allergies", label: "Allergies", value: "No known drug or food allergies", status: "VERIFIED", source: "PATIENT" },
      { patientId: p3.id, sessionId: s3.id, section: "familyHistory", fieldKey: "family_conditions", label: "Family History", value: "Father had coronary artery disease and diabetes", status: "NEEDS_REVIEW", source: "PATIENT" },
      { patientId: p3.id, sessionId: s3.id, section: "personalHistory", fieldKey: "lifestyle_habits", label: "Personal History", value: "Ex-smoker (quit 2015), no alcohol, mixed diet, walks 20 min/day", status: "NEEDS_REVIEW", source: "PATIENT" },
    ],
  });

  // Upload 3 real SVG sample documents linked to Patient 3
  const docRx = await prisma.uploadedDocument.create({
    data: {
      patientId: p3.id,
      docType: "PRESCRIPTION",
      fileName: "sample-prescription.svg",
      mimeType: "image/svg+xml",
      fileSize: 2800,
      storagePath: "samples/sample-prescription.svg",
      docDate: "2026-10-14",
      isSample: true,
      ocrMode: "DEMO_OCR",
      ocrStatus: "NEEDS_REVIEW",
      patientNameFound: "Vikram Sharma (Demo)",
      rawText: "City Care Clinic (DEMO)\nDate: 14 Oct 2026\nDx: Type 2 Diabetes Mellitus, Essential Hypertension\n1. Tab Metformin 500 mg (1-0-1)\n2. Tab Telmisartan 40 mg (1-0-0)\n3. Tab Atorvastatin 10 mg (0-0-1)",
    },
  });

  const docLab = await prisma.uploadedDocument.create({
    data: {
      patientId: p3.id,
      docType: "LAB_REPORT",
      fileName: "sample-lab-report.svg",
      mimeType: "image/svg+xml",
      fileSize: 3100,
      storagePath: "samples/sample-lab-report.svg",
      docDate: "2026-11-28",
      isSample: true,
      ocrMode: "DEMO_OCR",
      ocrStatus: "NEEDS_REVIEW",
      patientNameFound: "Vikram Sharma (Demo)",
      rawText: "Nova Demo Diagnostics\nDate: 28 Nov 2026\nHbA1c: 8.4 % (4.0-5.6)\nFasting Glucose: 164 mg/dL (70-100)\nLDL Cholesterol: 158 mg/dL (<100)\nCreatinine: 0.9 mg/dL (0.7-1.3)\nHemoglobin: 13.4 g/dL (13.0-17.0)",
    },
  });

  const docDis = await prisma.uploadedDocument.create({
    data: {
      patientId: p3.id,
      docType: "DISCHARGE_SUMMARY",
      fileName: "sample-discharge-summary.svg",
      mimeType: "image/svg+xml",
      fileSize: 2600,
      storagePath: "samples/sample-discharge-summary.svg",
      docDate: "2024-06-19",
      isSample: true,
      ocrMode: "DEMO_OCR",
      ocrStatus: "VERIFIED",
      patientNameFound: "Vikram Sharma (Demo)",
      rawText: "Sahyadri Demo Hospital\nDischarge Date: 19 Jun 2024\nDiagnosis: Acute Gastroenteritis with Mild Dehydration\nProcedure: IV Fluid Resuscitation",
    },
  });

  await prisma.extractedEntity.createMany({
    data: [
      // Prescription entities
      { documentId: docRx.id, patientId: p3.id, category: "DIAGNOSIS", name: "Diagnosis", value: "Type 2 Diabetes Mellitus", confidence: 0.94, verificationStatus: "VERIFIED" },
      { documentId: docRx.id, patientId: p3.id, category: "DIAGNOSIS", name: "Diagnosis", value: "Essential Hypertension", confidence: 0.92, verificationStatus: "VERIFIED" },
      { documentId: docRx.id, patientId: p3.id, category: "MEDICATION", name: "Metformin", value: "Tab Metformin", dosage: "500 mg", frequency: "BD (1-0-1 after meals)", confidence: 0.96, verificationStatus: "NEEDS_REVIEW" },
      { documentId: docRx.id, patientId: p3.id, category: "MEDICATION", name: "Telmisartan", value: "Tab Telmisartan", dosage: "40 mg", frequency: "OD (1-0-0 morning)", confidence: 0.93, verificationStatus: "NEEDS_REVIEW" },
      { documentId: docRx.id, patientId: p3.id, category: "MEDICATION", name: "Atorvastatin", value: "Tab Atorvastatin", dosage: "10 mg", frequency: "HS (0-0-1 night)", confidence: 0.78, verificationStatus: "NEEDS_REVIEW" },
      // Lab entities (with deterministic abnormality evaluation)
      { documentId: docLab.id, patientId: p3.id, category: "LAB_TEST", name: "HbA1c", value: "8.4", unit: "%", referenceRange: "4.0 - 5.6", isAbnormal: evaluateLabAbnormality("8.4", "%", "4.0 - 5.6"), confidence: 0.97, verificationStatus: "NEEDS_REVIEW" },
      { documentId: docLab.id, patientId: p3.id, category: "LAB_TEST", name: "Fasting Blood Glucose", value: "164", unit: "mg/dL", referenceRange: "70 - 100", isAbnormal: evaluateLabAbnormality("164", "mg/dL", "70 - 100"), confidence: 0.96, verificationStatus: "NEEDS_REVIEW" },
      { documentId: docLab.id, patientId: p3.id, category: "LAB_TEST", name: "LDL Cholesterol", value: "158", unit: "mg/dL", referenceRange: "< 100", isAbnormal: evaluateLabAbnormality("158", "mg/dL", "< 100"), confidence: 0.93, verificationStatus: "NEEDS_REVIEW" },
      { documentId: docLab.id, patientId: p3.id, category: "LAB_TEST", name: "Serum Creatinine", value: "0.9", unit: "mg/dL", referenceRange: "0.7 - 1.3", isAbnormal: evaluateLabAbnormality("0.9", "mg/dL", "0.7 - 1.3"), confidence: 0.95, verificationStatus: "VERIFIED" },
      { documentId: docLab.id, patientId: p3.id, category: "LAB_TEST", name: "Hemoglobin", value: "13.4", unit: "g/dL", referenceRange: "13.0 - 17.0", isAbnormal: evaluateLabAbnormality("13.4", "g/dL", "13.0 - 17.0"), confidence: 0.94, verificationStatus: "VERIFIED" },
      // Discharge entities
      { documentId: docDis.id, patientId: p3.id, category: "DIAGNOSIS", name: "Primary Diagnosis", value: "Acute Gastroenteritis with Mild Dehydration", confidence: 0.93, verificationStatus: "VERIFIED" },
      { documentId: docDis.id, patientId: p3.id, category: "PROCEDURE", name: "Procedure", value: "IV Fluid Resuscitation", confidence: 0.89, verificationStatus: "VERIFIED" },
    ],
  });

  await prisma.medicalTimelineEvent.createMany({
    data: [
      { patientId: p3.id, eventDate: "2024-06-19", dateKnown: true, eventType: "DISCHARGE_SUMMARY", title: "Discharge Summary — Acute Gastroenteritis", description: "Treated with IV fluid resuscitation at Sahyadri Demo Hospital.", sourceDocId: docDis.id, sourceLabel: "sample-discharge-summary.svg" },
      { patientId: p3.id, eventDate: "2026-10-14", dateKnown: true, eventType: "PRESCRIPTION", title: "OPD Prescription — Diabetes & Hypertension", description: "Metformin 500 mg BD, Telmisartan 40 mg OD, Atorvastatin 10 mg HS.", sourceDocId: docRx.id, sourceLabel: "sample-prescription.svg" },
      { patientId: p3.id, eventDate: "2026-11-28", dateKnown: true, eventType: "LAB_REPORT", title: "Pathology Panel — 3 Values Out of Range", description: "HbA1c 8.4%, Fasting Glucose 164 mg/dL, LDL 158 mg/dL flagged outside reference ranges.", sourceDocId: docLab.id, sourceLabel: "sample-lab-report.svg" },
      { patientId: p3.id, eventDate: null, dateKnown: false, eventType: "DIAGNOSIS", title: "Historical Note: Hypertension Initial Diagnosis", description: "Exact diagnosis date not available in uploaded records.", sourceLabel: "Patient history" },
      { patientId: p3.id, eventDate: new Date().toISOString().slice(0, 10), dateKnown: true, eventType: "CURRENT_COMPLAINT", title: "Current OPD Visit — Routine Follow-up", description: "Follow-up with new blood tests and mild fatigue for 2 weeks.", sourceLabel: "Kiosk Intake" },
    ],
  });

  // =========================================================================
  // PATIENT 4: Kavita Iyer — Completed consultation (for analytics & history)
  // =========================================================================
  const p4 = await prisma.patient.create({
    data: {
      mrn: "MK-2026-0004",
      fullName: "Kavita Iyer (Demo)",
      age: 35,
      dateOfBirth: "1991-07-05",
      gender: "FEMALE",
      mobile: "9820000404",
      isNewPatient: true,
      language: "en",
      status: "COMPLETED",
      priority: "ROUTINE",
      chiefSummary: "Dry cough and mild fever for 4 days",
      kioskId: "KIOSK-01",
      registeredAt: minsAgo(240),
    },
  });

  await prisma.consentRecord.create({
    data: {
      patientId: p4.id,
      language: "en",
      dataCollection: true,
      purposeProcessing: true,
      historyRecording: true,
      documentProcessing: true,
      hospitalSharing: true,
      status: "ACCEPTED",
      consentedAt: minsAgo(239),
    },
  });

  const s4 = await prisma.clinicalSession.create({
    data: {
      patientId: p4.id,
      mode: "ALLOPATHIC",
      status: "COMPLETED",
      pathway: "RESPIRATORY",
      currentStep: "completed",
      completenessScore: 100,
      aiEngineUsed: "DETERMINISTIC_ENGINE",
      startedAt: minsAgo(238),
      completedAt: minsAgo(234),
      durationSeconds: 198,
    },
  });

  await prisma.clinicalHistoryField.createMany({
    data: [
      { patientId: p4.id, sessionId: s4.id, section: "chiefComplaint", fieldKey: "primary_complaint", label: "Chief Complaint", value: "Dry cough and low-grade fever", status: "VERIFIED", source: "PATIENT" },
      { patientId: p4.id, sessionId: s4.id, section: "hpi", fieldKey: "onset_duration", label: "Onset & Duration", value: "4 days, mild sore throat", status: "VERIFIED", source: "PATIENT" },
      { patientId: p4.id, sessionId: s4.id, section: "pmh", fieldKey: "chronic_conditions", label: "Past Medical History", value: "No known chronic conditions", status: "VERIFIED", source: "PATIENT" },
      { patientId: p4.id, sessionId: s4.id, section: "allergies", fieldKey: "drug_food_allergies", label: "Allergies", value: "Penicillin (rash in childhood)", status: "VERIFIED", source: "PATIENT" },
    ],
  });

  // =========================================================================
  // PATIENT 5: Rohan Desai — AYUSH Dashavidha Pariksha mode completed
  // =========================================================================
  const p5 = await prisma.patient.create({
    data: {
      mrn: "MK-2026-0005",
      fullName: "Rohan Desai (Demo)",
      age: 29,
      dateOfBirth: "1997-11-30",
      gender: "MALE",
      mobile: "9820000505",
      isNewPatient: true,
      language: "en",
      status: "COMPLETED",
      priority: "ROUTINE",
      chiefSummary: "Preventive wellness intake (AYUSH Dashavidha Pariksha)",
      kioskId: "KIOSK-04",
      registeredAt: minsAgo(320),
    },
  });

  const s5 = await prisma.clinicalSession.create({
    data: {
      patientId: p5.id,
      mode: "AYUSH",
      status: "COMPLETED",
      pathway: "GENERAL",
      currentStep: "completed",
      completenessScore: 100,
      aiEngineUsed: "DETERMINISTIC_ENGINE",
      startedAt: minsAgo(318),
      completedAt: minsAgo(312),
      durationSeconds: 310,
    },
  });

  await prisma.ayushAssessment.create({
    data: {
      patientId: p5.id,
      sessionId: s5.id,
      prakriti: "Pitta-Kapha (self-reported questionnaire)",
      vikriti: "Mild acidity & disturbed sleep pattern",
      sara: "Madhyama (Moderate)",
      samhanana: "Pravara (Well-built)",
      pramana: "Proportionate (Normal BMI)",
      satmya: "Sarva Rasa Satmya",
      sattva: "Pravara",
      aharaShakti: "Madhyama (Moderate appetite & digestion)",
      vyayamaShakti: "Pravara (Regular morning exercise)",
      vaya: "Yuva (Young Adult — 29 yrs)",
      aharaNotes: "Prefers warm cooked vegetarian meals; consumes tea 3 times daily.",
      viharaNotes: "Desk job 9 hrs/day; late dinner around 10 PM; sleeps ~6 hours.",
      status: "COMPLETED",
    },
  });

  // =========================================================================
  // Generate 13-section Clinical Summaries + FHIR R4 Bundles for patients
  // =========================================================================
  for (const [patient, session, statusOverride] of [
    [p1, s1, "DRAFT"],
    [p2, s2, "DRAFT"],
    [p3, s3, "DRAFT"],
    [p4, s4, "APPROVED"],
  ] as const) {
    const [fields, entities, alerts] = await Promise.all([
      prisma.clinicalHistoryField.findMany({ where: { patientId: patient.id } }),
      prisma.extractedEntity.findMany({
        where: { patientId: patient.id },
        include: { document: { select: { fileName: true, docDate: true, docType: true } } },
      }),
      prisma.emergencyAlert.findMany({ where: { patientId: patient.id } }),
    ]);

    const { sections, missingItems, alertSummaries } = buildClinicalSummary({
      patient,
      historyFields: fields,
      extractedEntities: entities,
      alerts,
    });

    const summary = await prisma.clinicalSummary.create({
      data: {
        patientId: patient.id,
        sessionId: session.id,
        status: statusOverride,
        contentJson: JSON.stringify(sections),
        missingJson: JSON.stringify(missingItems),
        alertsJson: JSON.stringify(alertSummaries),
        generatedBy: "DETERMINISTIC_ENGINE",
        reviewedById: statusOverride === "APPROVED" ? doctor.id : null,
        reviewedAt: statusOverride === "APPROVED" ? minsAgo(180) : null,
        reviewNotes:
          statusOverride === "APPROVED"
            ? "History confirmed with patient. Penicillin allergy noted."
            : null,
      },
    });

    const bundle = buildFhirBundle({
      patient,
      summaryId: summary.id,
      summaryStatus: summary.status,
      sections,
      medications: entities.filter((e) => e.category === "MEDICATION"),
      labs: entities.filter((e) => e.category === "LAB_TEST"),
    });

    await prisma.clinicalSummary.update({
      where: { id: summary.id },
      data: { fhirBundleJson: JSON.stringify(bundle) },
    });

    if (statusOverride === "APPROVED") {
      await prisma.doctorReview.create({
        data: {
          patientId: patient.id,
          summaryId: summary.id,
          doctorId: doctor.id,
          action: "APPROVED",
          notes: "Clinical summary reviewed and confirmed during OPD consultation.",
          createdAt: minsAgo(180),
        },
      });
    }
  }

  // Seed Audit Logs
  await prisma.auditLog.createMany({
    data: [
      {
        actorRole: "SYSTEM",
        actorName: "Emergency Red-Flag Engine",
        action: "EMERGENCY_ALERT_CREATED",
        resourceType: "EmergencyAlert",
        patientId: p1.id,
        detailsJson: JSON.stringify({ ruleCode: "RF_CARDIAC_DYSPNEA", severity: "CRITICAL" }),
        createdAt: minsAgo(18),
      },
      {
        actorRole: "PATIENT",
        actorName: "Meera Patel (Demo)",
        action: "INTERVIEW_COMPLETED",
        resourceType: "ClinicalSession",
        resourceId: s2.id,
        patientId: p2.id,
        detailsJson: JSON.stringify({ pathway: "ABDOMINAL_PAIN", completeness: 100 }),
        createdAt: minsAgo(61),
      },
      {
        actorRole: "PATIENT",
        actorName: "Vikram Sharma (Demo)",
        action: "DOCUMENTS_PROCESSED",
        resourceType: "UploadedDocument",
        patientId: p3.id,
        detailsJson: JSON.stringify({ count: 3, ocrMode: "DEMO_OCR" }),
        createdAt: minsAgo(108),
      },
      {
        actorId: doctor.id,
        actorRole: "DOCTOR",
        actorName: doctor.name,
        action: "SUMMARY_APPROVED",
        resourceType: "Patient",
        patientId: p4.id,
        detailsJson: JSON.stringify({ note: "Approved during demo seed" }),
        createdAt: minsAgo(180),
      },
      {
        actorId: admin.id,
        actorRole: "ADMIN",
        actorName: admin.name,
        action: "DEMO_DATA_SEEDED",
        resourceType: "System",
        detailsJson: JSON.stringify({ patients: 5, users: 3, kiosks: 4 }),
        createdAt: minsAgo(360),
      },
      {
        actorId: triage.id,
        actorRole: "TRIAGE",
        actorName: triage.name,
        action: "KIOSK_HEALTH_CHECK",
        resourceType: "KioskDevice",
        detailsJson: JSON.stringify({ online: 4 }),
        createdAt: minsAgo(400),
      },
    ],
  });

  return {
    users: { doctor: doctor.email, admin: admin.email, triage: triage.email },
    patientsSeeded: 5,
    documentsSeeded: 3,
    alertsSeeded: 1,
  };
}
