"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Leaf, AlertCircle } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { DemoBanner } from "@/components/demo-banner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, Textarea } from "@/components/ui/input";

const FIELDS = [
  { key: "prakriti", label: "Prakriti (Baseline Constitution)", options: ["Vata", "Pitta", "Kapha", "Vata-Pitta", "Pitta-Kapha", "Vata-Kapha", "Sama / Not assessed"] },
  { key: "vikriti", label: "Vikriti (Current Imbalance)", options: ["Vata aggravation", "Pitta aggravation", "Kapha aggravation", "Mixed / Needs practitioner review"] },
  { key: "sara", label: "Sara (Tissue Quality)", options: ["Pravara (Excellent)", "Madhyama (Moderate)", "Avara (Low)", "Needs assessment"] },
  { key: "samhanana", label: "Samhanana (Body Build / Compactness)", options: ["Pravara (Well-built)", "Madhyama (Moderate)", "Avara (Lean/Fragile)"] },
  { key: "pramana", label: "Pramana (Body Proportion)", options: ["Proportionate", "Under-proportionate", "Over-proportionate", "Needs measurement"] },
  { key: "satmya", label: "Satmya (Adaptability / Wholesomeness)", options: ["Sarva Rasa Satmya", "Madhyama Satmya", "Eka Rasa Satmya"] },
  { key: "sattva", label: "Sattva (Mental Resilience)", options: ["Pravara (High)", "Madhyama (Moderate)", "Avara (Sensitive)"] },
  { key: "aharaShakti", label: "Ahara Shakti (Appetite & Digestion)", options: ["Pravara (Strong)", "Madhyama (Moderate)", "Avara (Weak)"] },
  { key: "vyayamaShakti", label: "Vyayama Shakti (Exercise Capacity)", options: ["Pravara (High)", "Madhyama (Moderate)", "Avara (Low)"] },
  { key: "vaya", label: "Vaya (Age Stage)", options: ["Bala (Child/Youth)", "Madhyama (Adult)", "Yuva (Young Adult)", "Vriddha (Senior)"] },
] as const;

export function KioskAyush({
  patient,
  sessionId,
  initialData,
}: {
  patient: { id: string; mrn: string; fullName: string };
  sessionId: string;
  initialData: Record<string, string | null | undefined>;
}) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>(() => {
    const out: Record<string, string> = {
      aharaNotes: String(initialData.aharaNotes || ""),
      viharaNotes: String(initialData.viharaNotes || ""),
    };
    for (const f of FIELDS) out[f.key] = String(initialData[f.key] || "");
    return out;
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/sessions/${sessionId}/ayush`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, status: "COMPLETED" }),
      });
      if (!res.ok) {
        setError("Could not save AYUSH assessment.");
        setSaving(false);
        return;
      }
      router.push(`/kiosk/${patient.id}/complete`);
    } catch {
      setError("Network error while saving.");
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <DemoBanner compact />
      <header className="bg-white border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BrandLogo href="/" size="sm" />
          <div className="hidden sm:block border-l border-slate-200 pl-3">
            <div className="text-sm font-semibold text-navy-900">{patient.fullName}</div>
            <div className="text-xs text-teal-700 font-medium">
              AYUSH Dashavidha Pariksha Mode (Separate Workflow)
            </div>
          </div>
        </div>
        <Link
          href={`/kiosk/${patient.id}/interview`}
          className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-navy-800"
        >
          <ArrowLeft className="w-4 h-4" />
          Switch to Allopathic Intake
        </Link>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <Leaf className="w-5 h-5 text-teal-600" />
                Dashavidha Pariksha &amp; Ahara-Vihara Intake
              </CardTitle>
              <CardDescription>
                Kept strictly separate from the standard allopathic history. Does NOT generate
                autonomous Ayurvedic diagnoses or prescriptions.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  {error}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-5">
                {FIELDS.map((f) => (
                  <div key={f.key} className="space-y-1.5">
                    <label className="text-sm font-semibold text-navy-800">{f.label}</label>
                    <Select
                      value={values[f.key] || ""}
                      onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                    >
                      <option value="">Select parameter...</option>
                      {f.options.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </Select>
                  </div>
                ))}
              </div>

              <div className="grid sm:grid-cols-2 gap-5 pt-2 border-t border-slate-100">
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-navy-800">
                    Ahara (Dietary Habits &amp; Preferences)
                  </label>
                  <Textarea
                    placeholder="Meal timings, preferences (warm/cold, spicy/mild), water intake, tea/coffee..."
                    value={values.aharaNotes}
                    onChange={(e) => setValues({ ...values, aharaNotes: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-navy-800">
                    Vihara (Lifestyle, Sleep &amp; Daily Routine)
                  </label>
                  <Textarea
                    placeholder="Sleep hours, exercise routine, work posture, stress levels..."
                    value={values.viharaNotes}
                    onChange={(e) => setValues({ ...values, viharaNotes: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button type="submit" variant="secondary" size="xl" disabled={saving}>
                  <CheckCircle2 className="w-5 h-5" />
                  {saving ? "Saving..." : "Submit AYUSH Intake"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      </main>
    </div>
  );
}
