export interface SummarySection {
  key: string;
  title: string;
  content: string;
  source: "PATIENT" | "DOCUMENT" | "CLINICIAN" | "NOT_PROVIDED";
  sourceRef?: string | null;
  verificationStatus: "VERIFIED" | "NEEDS_REVIEW" | "NOT_PROVIDED";
}

interface PatientInput {
  id: string;
  mrn: string;
  fullName: string;
  age: number;
  dateOfBirth: string | null;
  gender: string;
  mobile: string;
  abhaId: string | null;
  language: string;
  isNewPatient: boolean;
}

interface HistoryFieldInput {
  section: string;
  label: string;
  value: string;
  status: string;
  source: string;
  sourceDocId: string | null;
}

interface EntityInput {
  category: string;
  name: string;
  value: string;
  dosage: string | null;
  frequency: string | null;
  unit: string | null;
  referenceRange: string | null;
  isAbnormal: boolean | null;
  verificationStatus: string;
  document: { fileName: string; docDate: string | null; docType: string };
}

interface AlertInput {
  ruleCode: string;
  severity: string;
  title: string;
  status: string;
  triggerSymptomsJson: string;
}

function formatHistorySection(
  fields: HistoryFieldInput[],
  sectionKey: string,
  extraDocLines: string[] = [],
  docRef?: string | null
): {
  content: string;
  source: SummarySection["source"];
  sourceRef: string | null;
  verificationStatus: SummarySection["verificationStatus"];
} {
  const matched = fields.filter((f) => f.section === sectionKey && f.value.trim().length > 0);
  const lines = [
    ...matched.map((f) => `${f.label}: ${f.value}`),
    ...extraDocLines,
  ];

  if (lines.length === 0) {
    return {
      content: "Not provided during intake.",
      source: "NOT_PROVIDED",
      sourceRef: null,
      verificationStatus: "NOT_PROVIDED",
    };
  }

  const hasClinician = matched.some((f) => f.source === "CLINICIAN");
  const hasDoc = extraDocLines.length > 0 || matched.some((f) => f.source === "DOCUMENT");
  const allVerified = matched.length > 0 && matched.every((f) => f.status === "VERIFIED");

  return {
    content: lines.join("\n"),
    source: hasClinician ? "CLINICIAN" : matched.length === 0 && hasDoc ? "DOCUMENT" : hasDoc ? "DOCUMENT" : "PATIENT",
    sourceRef: docRef || (hasDoc ? "Uploaded medical record" : "Patient intake interview"),
    verificationStatus: allVerified && extraDocLines.length === 0 ? "VERIFIED" : "NEEDS_REVIEW",
  };
}

/**
 * Generates a structured 13-section clinical summary draft.
 * Strictly NEVER generates autonomous diagnoses or treatment plans.
 */
export function buildClinicalSummary(params: {
  patient: PatientInput;
  historyFields: HistoryFieldInput[];
  extractedEntities: EntityInput[];
  alerts: AlertInput[];
}): {
  sections: SummarySection[];
  missingItems: string[];
  alertSummaries: string[];
} {
  const { patient, historyFields, extractedEntities, alerts } = params;

  const docDiagnoses = extractedEntities
    .filter((e) => e.category === "DIAGNOSIS" && e.verificationStatus !== "REJECTED")
    .map((e) => `${e.value} (${e.document.fileName}, ${e.document.docDate || "Unknown date"})`);

  const docMeds = extractedEntities
    .filter((e) => e.category === "MEDICATION" && e.verificationStatus !== "REJECTED")
    .map((e) => {
      const parts = [e.value, e.dosage, e.frequency].filter(Boolean).join(" — ");
      return `${parts} [${e.document.fileName}]`;
    });

  const docProcedures = extractedEntities
    .filter((e) => e.category === "PROCEDURE" && e.verificationStatus !== "REJECTED")
    .map((e) => `${e.value} (${e.document.docDate || "Unknown date"})`);

  const docLabs = extractedEntities
    .filter((e) => e.category === "LAB_TEST" && e.verificationStatus !== "REJECTED")
    .map((e) => {
      const ref = e.referenceRange ? ` (Ref: ${e.referenceRange})` : "";
      const flag = e.isAbnormal === true ? " [OUT OF RANGE]" : e.isAbnormal === false ? " [Within range]" : "";
      return `${e.name}: ${e.value}${e.unit ? ` ${e.unit}` : ""}${ref}${flag} — ${e.document.docDate || "Unknown date"}`;
    });

  const cc = formatHistorySection(historyFields, "chiefComplaint");
  const hpi = formatHistorySection(historyFields, "hpi");
  const pmh = formatHistorySection(historyFields, "pmh", docDiagnoses, docDiagnoses.length > 0 ? "Previous records + interview" : null);
  const psh = formatHistorySection(historyFields, "psh", docProcedures, docProcedures.length > 0 ? "Discharge summary + interview" : null);
  const meds = formatHistorySection(historyFields, "medications", docMeds, docMeds.length > 0 ? "Prescription OCR + interview" : null);
  const allergies = formatHistorySection(historyFields, "allergies");
  const fam = formatHistorySection(historyFields, "familyHistory");
  const pers = formatHistorySection(historyFields, "personalHistory");
  const ros = formatHistorySection(historyFields, "ros");

  const alertSummaries = alerts.map(
    (a) => `[${a.severity}] ${a.title} — Rule: ${a.ruleCode} (Status: ${a.status})`
  );

  const coreChecks: [string, SummarySection["verificationStatus"]][] = [
    ["Chief Complaint", cc.verificationStatus],
    ["History of Present Illness", hpi.verificationStatus],
    ["Past Medical History", pmh.verificationStatus],
    ["Past Surgical History", psh.verificationStatus],
    ["Current Medications", meds.verificationStatus],
    ["Allergies", allergies.verificationStatus],
    ["Family History", fam.verificationStatus],
    ["Personal History", pers.verificationStatus],
    ["Review of Systems", ros.verificationStatus],
  ];

  const missingItems = coreChecks
    .filter(([, status]) => status === "NOT_PROVIDED")
    .map(([label]) => `${label} — not yet provided`);

  if (historyFields.some((f) => f.status === "CLARIFICATION_NEEDED")) {
    for (const f of historyFields.filter((x) => x.status === "CLARIFICATION_NEEDED")) {
      missingItems.push(`${f.label} — unclear response requires clinician clarification`);
    }
  }

  // Detect conflicting information between patient self-report and uploaded documents
  const conflicts = detectHistoryConflicts({ historyFields, extractedEntities });
  for (const c of conflicts) {
    alertSummaries.push(`[CONFLICT] ${c}`);
  }

  const demoText = [
    `Name: ${patient.fullName} | MRN: ${patient.mrn}`,
    `Age/Gender: ${patient.age} years / ${patient.gender}${patient.dateOfBirth ? ` (DOB: ${patient.dateOfBirth})` : ""}`,
    `Mobile (Demo): ${patient.mobile} | Visit: ${patient.isNewPatient ? "New Patient" : "Existing Patient"}`,
    `Language: ${patient.language.toUpperCase()} | ABHA (Demo): ${patient.abhaId || "Not provided"}`,
  ].join("\n");

  const sections: SummarySection[] = [
    {
      key: "demographics",
      title: "1. Patient Demographics",
      content: demoText,
      source: "PATIENT",
      sourceRef: "Kiosk registration",
      verificationStatus: "VERIFIED",
    },
    { key: "chiefComplaint", title: "2. Chief Complaint", ...cc },
    { key: "hpi", title: "3. History of Present Illness", ...hpi },
    { key: "pmh", title: "4. Past Medical History", ...pmh },
    { key: "psh", title: "5. Past Surgical History", ...psh },
    { key: "medications", title: "6. Medication History", ...meds },
    { key: "allergies", title: "7. Allergies", ...allergies },
    { key: "familyHistory", title: "8. Family History", ...fam },
    { key: "personalHistory", title: "9. Personal History", ...pers },
    { key: "ros", title: "10. Review of Systems", ...ros },
    {
      key: "investigations",
      title: "11. Previous Investigation Summary",
      content:
        docLabs.length > 0
          ? docLabs.join("\n")
          : "No laboratory investigation reports uploaded or extracted.",
      source: docLabs.length > 0 ? "DOCUMENT" : "NOT_PROVIDED",
      sourceRef: docLabs.length > 0 ? "Uploaded lab report(s)" : null,
      verificationStatus: docLabs.length > 0 ? "NEEDS_REVIEW" : "NOT_PROVIDED",
    },
    {
      key: "alerts",
      title: "12. Important Alerts",
      content:
        alertSummaries.length > 0
          ? alertSummaries.join("\n")
          : "No red-flag escalation alerts recorded.",
      source: alertSummaries.length > 0 ? "CLINICIAN" : "PATIENT",
      sourceRef: alertSummaries.length > 0 ? "Emergency Red-Flag Rule Engine" : "Intake screening",
      verificationStatus: alertSummaries.length > 0 ? "NEEDS_REVIEW" : "VERIFIED",
    },
    {
      key: "missingInfo",
      title: "13. Missing Information",
      content:
        missingItems.length > 0
          ? missingItems.join("\n")
          : "All 9 core clinical history sections have been captured.",
      source: missingItems.length > 0 ? "NOT_PROVIDED" : "PATIENT",
      sourceRef: "Clinical completeness tracker",
      verificationStatus: missingItems.length > 0 ? "NEEDS_REVIEW" : "VERIFIED",
    },
  ];

  return { sections, missingItems, alertSummaries };
}

export function detectHistoryConflicts(params: {
  historyFields: { section: string; value: string }[];
  extractedEntities: {
    category: string;
    name: string;
    value: string;
    verificationStatus: string;
    document: { fileName: string; docDate: string | null };
  }[];
}): string[] {
  const conflicts: string[] = [];
  const activeEntities = params.extractedEntities.filter((e) => e.verificationStatus !== "REJECTED");

  const medsText = params.historyFields
    .filter((f) => f.section === "medications")
    .map((f) => f.value.toLowerCase())
    .join(" ");
  const docMeds = activeEntities.filter((e) => e.category === "MEDICATION");
  if (
    docMeds.length > 0 &&
    (medsText.includes("no regular medicine") ||
      medsText.includes("no medication") ||
      medsText.includes("none"))
  ) {
    conflicts.push(
      `Patient reported no regular medications, but uploaded document(s) list ${docMeds
        .map((m) => m.name)
        .join(", ")}. Please reconcile with patient.`
    );
  }

  const pmhText = params.historyFields
    .filter((f) => f.section === "pmh")
    .map((f) => f.value.toLowerCase())
    .join(" ");
  const docDx = activeEntities.filter((e) => e.category === "DIAGNOSIS");
  if (
    docDx.length > 0 &&
    (pmhText.includes("no known condition") || pmhText.includes("no chronic"))
  ) {
    conflicts.push(
      `Patient reported no known chronic conditions, but uploaded document(s) mention: ${docDx
        .map((d) => d.value)
        .join(", ")}.`
    );
  }

  const pshText = params.historyFields
    .filter((f) => f.section === "psh")
    .map((f) => f.value.toLowerCase())
    .join(" ");
  const docProc = activeEntities.filter((e) => e.category === "PROCEDURE");
  if (
    docProc.length > 0 &&
    (pshText.includes("no previous surger") || pshText.includes("no surger"))
  ) {
    conflicts.push(
      `Patient reported no previous surgeries/procedures, but discharge summary notes: ${docProc
        .map((p) => p.value)
        .join(", ")}.`
    );
  }

  return conflicts;
}
