import { describe, it, expect } from "vitest";
import { evaluateRedFlags } from "@/lib/ai/red-flag-engine";
import {
  detectPathway,
  processDeterministicTurn,
  calculateCompleteness,
} from "@/lib/ai/interview-engine";
import { evaluateLabAbnormality } from "@/lib/utils";
import { buildClinicalSummary, detectHistoryConflicts } from "@/lib/ai/summary-generator";
import { buildFhirBundle } from "@/lib/ai/fhir-builder";

describe("Emergency Red-Flag Engine", () => {
  it("flags chest pain with breathlessness as CRITICAL", () => {
    const res = evaluateRedFlags("I have heavy chest pain and breathlessness since morning");
    expect(res).not.toBeNull();
    expect(res?.ruleCode).toBe("RF_CARDIAC_DYSPNEA");
    expect(res?.severity).toBe("CRITICAL");
  });

  it("flags sudden facial drooping and slurred speech as STROKE FAST", () => {
    const res = evaluateRedFlags("My father has facial drooping and slurred speech");
    expect(res?.ruleCode).toBe("RF_STROKE_FAST");
  });

  it("flags severe breathing difficulty", () => {
    const res = evaluateRedFlags("I cannot breathe properly and I am gasping");
    expect(res?.ruleCode).toBe("RF_SEVERE_RESP");
  });

  it("flags severe headache with neck stiffness", () => {
    const res = evaluateRedFlags("Sudden severe headache with neck stiffness and fever");
    expect(res?.ruleCode).toBe("RF_HEADACHE_URGENT");
  });

  it("does NOT falsely flag mild acidity or knee pain", () => {
    expect(evaluateRedFlags("mild acidity after dinner")).toBeNull();
    expect(evaluateRedFlags("routine checkup for diabetes")).toBeNull();
  });
});

describe("Adaptive Interview Engine", () => {
  it("routes chest pain into SOCRATES pathway", () => {
    expect(detectPathway("Chest pain since today")).toBe("CHEST_PAIN");
    const turn = processDeterministicTurn({
      pathway: "GENERAL",
      currentStepId: "chief_complaint",
      userAnswer: "Chest pain",
      language: "en",
    });
    expect(turn.detectedPathway).toBe("CHEST_PAIN");
    expect(turn.assistantMessage.toLowerCase()).toContain("socrates");
  });

  it("routes abdominal pain into abdominal pathway in Gujarati", () => {
    const turn = processDeterministicTurn({
      pathway: "GENERAL",
      currentStepId: "chief_complaint",
      userAnswer: "પેટમાં દુખાવો",
      language: "gu",
    });
    expect(turn.detectedPathway).toBe("ABDOMINAL_PAIN");
    expect(turn.quickOptions.length).toBeGreaterThan(0);
  });

  it("routes headache into its own adaptive pathway", () => {
    expect(detectPathway("Severe headache since yesterday")).toBe("HEADACHE");
    const turn = processDeterministicTurn({
      pathway: "GENERAL",
      currentStepId: "chief_complaint",
      userAnswer: "Headache",
      language: "en",
    });
    expect(turn.detectedPathway).toBe("HEADACHE");
    expect(turn.assistantMessage.toLowerCase()).toContain("headache");
  });

  it("detects conflicts between patient self-report and uploaded documents", () => {
    const conflicts = detectHistoryConflicts({
      historyFields: [{ section: "medications", value: "No regular medicines" }],
      extractedEntities: [
        {
          category: "MEDICATION",
          name: "Metformin",
          value: "Tab Metformin 500 mg",
          verificationStatus: "NEEDS_REVIEW",
          document: { fileName: "sample-prescription.svg", docDate: "2026-10-14" },
        },
      ],
    });
    expect(conflicts.length).toBe(1);
    expect(conflicts[0]).toContain("Metformin");
  });

  it("calculates completeness accurately without fabricating missing sections", () => {
    const comp = calculateCompleteness([
      { section: "chiefComplaint", value: "Fever", status: "NEEDS_REVIEW" },
      { section: "hpi", value: "3 days", status: "NEEDS_REVIEW" },
      { section: "pmh", value: "?", status: "CLARIFICATION_NEEDED" },
    ]);
    expect(comp.completedSections).toContain("chiefComplaint");
    expect(comp.clarificationSections).toContain("pmh");
    expect(comp.missingSections).toContain("allergies");
    expect(comp.score).toBe(Math.round((2 / 9) * 100));
  });
});

describe("Lab Reference Range Evaluation", () => {
  it("flags out-of-range values only when value, unit, and range exist", () => {
    expect(evaluateLabAbnormality("8.4", "%", "4.0 - 5.6")).toBe(true);
    expect(evaluateLabAbnormality("0.9", "mg/dL", "0.7 - 1.3")).toBe(false);
    expect(evaluateLabAbnormality("158", "mg/dL", "< 100")).toBe(true);
    expect(evaluateLabAbnormality("85", "mg/dL", "< 100")).toBe(false);
    expect(evaluateLabAbnormality("158", null, "< 100")).toBeNull();
    expect(evaluateLabAbnormality("158", "mg/dL", null)).toBeNull();
  });
});

describe("Clinical Summary & FHIR Builder", () => {
  it("generates all 13 sections and a demo-labeled FHIR R4 bundle", () => {
    const patient = {
      id: "p-test",
      mrn: "MK-2026-9999",
      fullName: "Test Patient (Demo)",
      age: 45,
      dateOfBirth: "1981-01-01",
      gender: "MALE",
      mobile: "9999999999",
      abhaId: "91-0000-0000-0001",
      language: "en",
      isNewPatient: true,
    };

    const { sections, missingItems } = buildClinicalSummary({
      patient,
      historyFields: [
        { section: "chiefComplaint", label: "Chief Complaint", value: "Abdominal pain", status: "NEEDS_REVIEW", source: "PATIENT", sourceDocId: null },
      ],
      extractedEntities: [
        {
          category: "LAB_TEST",
          name: "HbA1c",
          value: "8.4",
          dosage: null,
          frequency: null,
          unit: "%",
          referenceRange: "4.0 - 5.6",
          isAbnormal: true,
          verificationStatus: "NEEDS_REVIEW",
          document: { fileName: "sample-lab-report.svg", docDate: "2026-11-28", docType: "LAB_REPORT" },
        },
      ],
      alerts: [],
    });

    expect(sections).toHaveLength(13);
    expect(missingItems.length).toBeGreaterThan(0);
    const bundle = buildFhirBundle({
      patient,
      summaryId: "sum-1",
      summaryStatus: "DRAFT",
      sections,
      medications: [],
      labs: [{ name: "HbA1c", value: "8.4", unit: "%", referenceRange: "4.0 - 5.6", isAbnormal: true }],
    });
    expect(bundle.resourceType).toBe("Bundle");
    expect(bundle.meta.disclaimer).toContain("NOT CONNECTED TO LIVE ABDM");
  });
});
