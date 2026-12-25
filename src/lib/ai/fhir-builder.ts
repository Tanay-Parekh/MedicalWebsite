import type { SummarySection } from "./summary-generator";

/**
 * Generates an ABDM/FHIR R4-compatible demonstration bundle.
 * DEMO INTEGRATION ONLY — NOT CONNECTED TO LIVE ABDM.
 */
export function buildFhirBundle(params: {
  patient: {
    id: string;
    mrn: string;
    fullName: string;
    age: number;
    gender: string;
    dateOfBirth: string | null;
    abhaId: string | null;
    mobile: string;
  };
  summaryId: string;
  summaryStatus: string;
  sections: SummarySection[];
  medications: { name: string; dosage?: string | null; frequency?: string | null }[];
  labs: { name: string; value: string; unit?: string | null; referenceRange?: string | null; isAbnormal?: boolean | null }[];
}) {
  const { patient, summaryId, summaryStatus, sections, medications, labs } = params;
  const now = new Date().toISOString();
  const genderMap: Record<string, string> = {
    MALE: "male",
    FEMALE: "female",
    OTHER: "other",
  };

  const entries: Record<string, unknown>[] = [
    {
      fullUrl: `urn:uuid:patient-${patient.id}`,
      resource: {
        resourceType: "Patient",
        id: patient.id,
        meta: {
          profile: ["https://nrces.in/ndhm/fhir/r4/StructureDefinition/Patient"],
          tag: [{ code: "DEMO-ONLY", display: "DEMO INTEGRATION – NOT CONNECTED TO LIVE ABDM" }],
        },
        identifier: [
          { system: "https://medikiosk.demo/mrn", value: patient.mrn },
          ...(patient.abhaId
            ? [{ system: "https://healthid.abdm.gov.in/demo", value: patient.abhaId }]
            : []),
        ],
        name: [{ text: patient.fullName }],
        telecom: [{ system: "phone", value: patient.mobile }],
        gender: genderMap[patient.gender] || "unknown",
        birthDate: patient.dateOfBirth || undefined,
      },
    },
    {
      fullUrl: `urn:uuid:composition-${summaryId}`,
      resource: {
        resourceType: "Composition",
        id: summaryId,
        status: summaryStatus === "APPROVED" ? "final" : "preliminary",
        type: {
          coding: [
            {
              system: "http://loinc.org",
              code: "34108-1",
              display: "Outpatient Note (Draft Intake Summary)",
            },
          ],
        },
        subject: { reference: `urn:uuid:patient-${patient.id}` },
        date: now,
        title: "CareBridge Structured Clinical Intake Summary (Demo)",
        section: sections.map((s) => ({
          title: s.title,
          code: { text: s.key },
          text: {
            status: s.verificationStatus === "VERIFIED" ? "generated" : "additional",
            div: s.content,
          },
        })),
      },
    },
  ];

  medications.forEach((m, idx) => {
    entries.push({
      fullUrl: `urn:uuid:med-${idx + 1}`,
      resource: {
        resourceType: "MedicationStatement",
        status: "unknown",
        subject: { reference: `urn:uuid:patient-${patient.id}` },
        medicationCodeableConcept: { text: m.name },
        dosage: [{ text: [m.dosage, m.frequency].filter(Boolean).join(" ") || "Unspecified" }],
      },
    });
  });

  labs.forEach((l, idx) => {
    entries.push({
      fullUrl: `urn:uuid:obs-${idx + 1}`,
      resource: {
        resourceType: "Observation",
        status: "preliminary",
        category: [{ text: "laboratory" }],
        code: { text: l.name },
        subject: { reference: `urn:uuid:patient-${patient.id}` },
        valueString: `${l.value}${l.unit ? ` ${l.unit}` : ""}`,
        referenceRange: l.referenceRange ? [{ text: l.referenceRange }] : undefined,
        interpretation:
          l.isAbnormal === true
            ? [{ coding: [{ code: "A", display: "Out of reference range" }] }]
            : l.isAbnormal === false
            ? [{ coding: [{ code: "N", display: "Within reference range" }] }]
            : undefined,
      },
    });
  });

  return {
    resourceType: "Bundle",
    type: "document",
    timestamp: now,
    meta: {
      disclaimer: "DEMO INTEGRATION – NOT CONNECTED TO LIVE ABDM",
    },
    identifier: {
      system: "https://medikiosk.demo/bundle",
      value: `FHIR-${patient.mrn}-${summaryId.slice(-6)}`,
    },
    entry: entries,
  };
}
