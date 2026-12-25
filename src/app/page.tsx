import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  FileScan,
  Languages,
  Lock,
  Mic,
  ShieldCheck,
  Stethoscope,
  Timer,
  Leaf,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { DemoBanner } from "@/components/demo-banner";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const features = [
  {
    icon: Languages,
    title: "Multilingual Voice & Touch Intake",
    desc: "Designed for Indian OPDs with English, Hindi, and Gujarati support, large touchscreen buttons, text-to-speech prompts, and optional browser voice input.",
  },
  {
    icon: ClipboardList,
    title: "Adaptive Clinical Questioning",
    desc: "Follows structured pathways such as SOCRATES for chest pain and targeted abdominal-pain questions instead of rigid, repetitive forms.",
  },
  {
    icon: AlertTriangle,
    title: "Emergency Red-Flag Escalation",
    desc: "Rule-based safety layer flags high-risk symptom combinations like chest pain with breathlessness, pauses the interview, and alerts triage staff immediately.",
  },
  {
    icon: FileScan,
    title: "Medical Document Digitization",
    desc: "Upload prescriptions, lab reports, and discharge summaries to extract medications, reference-checked lab values, and dates with confidence scores.",
  },
  {
    icon: Stethoscope,
    title: "Source-Linked Clinical Summary",
    desc: "Generates a 13-section draft summary showing whether each detail came from the patient, an uploaded document, or a clinician edit.",
  },
  {
    icon: Leaf,
    title: "Optional AYUSH Assessment Mode",
    desc: "Dedicated Dashavidha Pariksha and Ahara-Vihara intake module kept strictly separate from the standard allopathic clinical history workflow.",
  },
];

const steps = [
  {
    num: "01",
    title: "Self Check-In & Consent",
    desc: "Patient registers basic details (no Aadhaar required), selects English, Hindi, or Gujarati, and reviews accessible informed consent with audio readout.",
  },
  {
    num: "02",
    title: "Adaptive AI History Interview",
    desc: "Conversational assistant asks symptom-specific follow-ups via tap, text, or voice while tracking clinical completeness across all 9 history sections.",
  },
  {
    num: "03",
    title: "Upload Previous Reports",
    desc: "Prescriptions, pathology reports, and discharge summaries are scanned into structured, confidence-tagged records for manual verification.",
  },
  {
    num: "04",
    title: "Doctor Review & Confirmation",
    desc: "Physician sees the timeline, alerts, missing fields, and source-linked draft summary — editing and confirming before finalizing the consultation.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-navy-800">
      <DemoBanner />

      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <BrandLogo href="/" size="md" className="shrink-0" />
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-navy-800 transition-colors">
              Capabilities
            </a>
            <a href="#how-it-works" className="hover:text-navy-800 transition-colors">
              How It Works
            </a>
            <a href="#workflow" className="hover:text-navy-800 transition-colors">
              Workflow
            </a>
            <a href="#security" className="hover:text-navy-800 transition-colors">
              Privacy &amp; Safety
            </a>
          </nav>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/login"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }), "sm:h-10 sm:px-4 sm:text-sm")}
            >
              Doctor Login
            </Link>
            <Link
              href="/kiosk"
              className={cn(buttonVariants({ variant: "secondary", size: "sm" }), "hidden sm:inline-flex sm:h-10 sm:px-4 sm:text-sm")}
            >
              Start Patient Check-in
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-slate-200 bg-slate-50/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold">
                <Activity className="w-3.5 h-3.5" />
                Connecting Patients and Better Care.
              </div>
              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-navy-900 leading-[1.12]">
                Your Medical History.
                <br />
                <span className="text-teal-700">Structured Before Your Consultation.</span>
              </h1>
              <p className="text-lg text-slate-600 max-w-2xl leading-relaxed">
                CareBridge is an AI-assisted clinical case-taking platform that helps patients share
                their symptoms and past medical documents in their preferred language — giving
                doctors a verified, source-linked draft summary before the consultation begins.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/kiosk"
                  className={cn(buttonVariants({ variant: "secondary", size: "xl" }))}
                >
                  Start Patient Check-in
                  <ArrowRight className="w-5 h-5" />
                </Link>
                <Link
                  href="/login"
                  className={cn(buttonVariants({ variant: "default", size: "xl" }))}
                >
                  Doctor Login
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 text-sm text-slate-600">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                  English, Hindi &amp; Gujarati
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                  Works offline from API keys (Demo AI)
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                  Human-in-the-loop safety
                </div>
              </div>
            </div>

            {/* Clean Clinical Intake Preview Card */}
            <div className="lg:col-span-5">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-elevated overflow-hidden">
                <div className="bg-navy-800 px-5 py-3.5 flex items-center justify-between text-white">
                  <span className="text-sm font-semibold">Live Clinical Summary Preview</span>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200 border border-amber-300/30">
                    DRAFT — NEEDS REVIEW
                  </span>
                </div>
                <div className="p-5 space-y-4 text-sm">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div>
                      <div className="font-semibold text-navy-900">Meera Patel (Demo)</div>
                      <div className="text-xs text-slate-500">42 Y / Female • MRN: MK-2026-0002</div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-xs font-medium">
                      100% Complete
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Chief Complaint
                        </span>
                        <span className="text-[10px] font-medium text-teal-700">Source: Patient</span>
                      </div>
                      <p className="text-navy-900">
                        Epigastric burning abdominal pain worsening after spicy meals (1 week).
                      </p>
                    </div>

                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Allergies &amp; Medications
                        </span>
                        <span className="text-[10px] font-medium text-amber-700">Needs Review</span>
                      </div>
                      <p className="text-navy-900">
                        NSAIDs sensitivity reported. Regular Levothyroxine 50 mcg OD.
                      </p>
                    </div>

                    <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5">
                      <AlertTriangle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
                      <div>
                        <div className="text-xs font-semibold text-red-800">
                          Red-Flag Escalation Active in Queue
                        </div>
                        <div className="text-xs text-red-700">
                          1 emergency chest-pain case flagged for immediate human triage.
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-between text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Timer className="w-3.5 h-3.5 text-teal-600" />
                      Synthetic demo data
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Mic className="w-3.5 h-3.5 text-teal-600" />
                      Voice &amp; touch enabled
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="max-w-2xl mb-12">
            <h2 className="text-3xl font-bold tracking-tight text-navy-900">
              Built for Real Outpatient Workflows
            </h2>
            <p className="mt-3 text-slate-600">
              Every module is designed to reduce repetitive clerical history-taking while keeping
              clinical judgment firmly in the hands of licensed doctors.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="p-6 rounded-xl border border-slate-200 bg-white shadow-card hover:border-teal-300 transition-colors"
                >
                  <div className="w-10 h-10 rounded-lg bg-navy-50 border border-navy-100 text-teal-700 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-semibold text-navy-900">{f.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="border-y border-slate-200 bg-slate-50/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
            <div className="max-w-2xl mb-12">
              <h2 className="text-3xl font-bold tracking-tight text-navy-900">How It Works</h2>
              <p className="mt-3 text-slate-600">
                A clear four-stage journey from hospital lobby check-in to doctor-verified chart.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {steps.map((s) => (
                <div
                  key={s.num}
                  className="bg-white rounded-xl border border-slate-200 p-6 shadow-card flex flex-col"
                >
                  <span className="text-xs font-bold tracking-widest text-teal-700 bg-teal-50 border border-teal-200 self-start px-2.5 py-1 rounded-full mb-4">
                    STEP {s.num}
                  </span>
                  <h3 className="text-base font-semibold text-navy-900">{s.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Patient-to-Doctor Workflow Illustration (Clean SVG) */}
        <section id="workflow" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="max-w-2xl mb-10">
            <h2 className="text-3xl font-bold tracking-tight text-navy-900">
              Patient-to-Doctor Data Flow
            </h2>
            <p className="mt-3 text-slate-600">
              Structured intake, document extraction, red-flag safety checks, and FHIR-compatible
              draft output in one connected system.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-card overflow-x-auto">
            <svg
              viewBox="0 0 1000 220"
              className="w-full min-w-[760px] h-auto"
              role="img"
              aria-label="Patient to doctor workflow diagram"
            >
              {/* Arrows */}
              <path d="M185 110 H235" stroke="#0d9488" strokeWidth="3" markerEnd="url(#arrow)" />
              <path d="M405 110 H455" stroke="#0d9488" strokeWidth="3" markerEnd="url(#arrow)" />
              <path d="M625 110 H675" stroke="#0d9488" strokeWidth="3" markerEnd="url(#arrow)" />
              <path d="M845 110 H870" stroke="#0d9488" strokeWidth="3" />
              <path d="M540 160 V195 H760 V165" stroke="#dc2626" strokeWidth="2.5" strokeDasharray="5,4" fill="none" />
              <defs>
                <marker id="arrow" markerWidth="10" markerHeight="10" refX="7" refY="3" orient="auto">
                  <path d="M0,0 L0,6 L8,3 z" fill="#0d9488" />
                </marker>
              </defs>

              {/* Node 1 */}
              <rect x="15" y="45" width="170" height="120" rx="14" fill="#f8fafc" stroke="#0f2942" strokeWidth="2" />
              <text x="100" y="84" textAnchor="middle" fontFamily="Arial" fontSize="13" fontWeight="700" fill="#0d9488">1. PATIENT KIOSK</text>
              <text x="100" y="108" textAnchor="middle" fontFamily="Arial" fontSize="12" fill="#0f2942">ID, EN / HI / GU</text>
              <text x="100" y="128" textAnchor="middle" fontFamily="Arial" fontSize="12" fill="#475569">Informed Consent</text>
              <text x="100" y="146" textAnchor="middle" fontFamily="Arial" fontSize="11" fill="#64748b">+ Audio Readout</text>

              {/* Node 2 */}
              <rect x="235" y="45" width="170" height="120" rx="14" fill="#f8fafc" stroke="#0f2942" strokeWidth="2" />
              <text x="320" y="84" textAnchor="middle" fontFamily="Arial" fontSize="13" fontWeight="700" fill="#0d9488">2. ADAPTIVE AI</text>
              <text x="320" y="108" textAnchor="middle" fontFamily="Arial" fontSize="12" fill="#0f2942">SOCRATES / GI Path</text>
              <text x="320" y="128" textAnchor="middle" fontFamily="Arial" fontSize="12" fill="#475569">Completeness Tracker</text>
              <text x="320" y="146" textAnchor="middle" fontFamily="Arial" fontSize="11" fill="#64748b">Gemini or Demo Engine</text>

              {/* Node 3 */}
              <rect x="455" y="45" width="170" height="120" rx="14" fill="#f8fafc" stroke="#0f2942" strokeWidth="2" />
              <text x="540" y="84" textAnchor="middle" fontFamily="Arial" fontSize="13" fontWeight="700" fill="#0d9488">3. DOCS &amp; TIMELINE</text>
              <text x="540" y="108" textAnchor="middle" fontFamily="Arial" fontSize="12" fill="#0f2942">Rx, Labs, Discharge</text>
              <text x="540" y="128" textAnchor="middle" fontFamily="Arial" fontSize="12" fill="#475569">OCR Confidence</text>
              <text x="540" y="146" textAnchor="middle" fontFamily="Arial" fontSize="11" fill="#64748b">Ref-Range Flags</text>

              {/* Node 4 */}
              <rect x="675" y="45" width="170" height="120" rx="14" fill="#0f2942" stroke="#0f2942" strokeWidth="2" />
              <text x="760" y="84" textAnchor="middle" fontFamily="Arial" fontSize="13" fontWeight="700" fill="#5eead4">4. DOCTOR PORTAL</text>
              <text x="760" y="108" textAnchor="middle" fontFamily="Arial" fontSize="12" fill="#ffffff">13-Section Summary</text>
              <text x="760" y="128" textAnchor="middle" fontFamily="Arial" fontSize="12" fill="#cbd5e1">Edit, Verify, Approve</text>
              <text x="760" y="146" textAnchor="middle" fontFamily="Arial" fontSize="11" fill="#94a3b8">Audit Trail + FHIR</text>

              {/* Node 5 small */}
              <rect x="870" y="70" width="115" height="70" rx="10" fill="#f0fdfa" stroke="#0d9488" strokeWidth="2" />
              <text x="927" y="101" textAnchor="middle" fontFamily="Arial" fontSize="11" fontWeight="700" fill="#0f766e">DEMO ABDM</text>
              <text x="927" y="120" textAnchor="middle" fontFamily="Arial" fontSize="10" fill="#115e59">FHIR R4 Bundle</text>

              {/* Red flag label */}
              <rect x="575" y="179" width="150" height="28" rx="6" fill="#fef2f2" stroke="#ef4444" />
              <text x="650" y="197" textAnchor="middle" fontFamily="Arial" fontSize="10" fontWeight="700" fill="#b91c1c">Red-Flag Escalation Path</text>
            </svg>
          </div>
        </section>

        {/* Privacy & Security */}
        <section id="security" className="border-t border-slate-200 bg-navy-900 text-slate-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 grid lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/15 border border-teal-400/30 text-teal-300 text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                Privacy-Conscious Design
              </div>
              <h2 className="text-3xl font-bold tracking-tight text-white">
                Safety, Consent &amp; Clear Boundaries
              </h2>
              <p className="text-slate-300 leading-relaxed">
                This hackathon prototype applies security-minded defaults and transparent AI
                guardrails while explicitly labeling all simulated integrations.
              </p>
            </div>
            <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
              {[
                {
                  icon: Lock,
                  title: "Role-Based Access & Audit Trail",
                  desc: "Protected staff routes use bcrypt hashing, signed httpOnly sessions, scoped kiosk cookies, and immutable review audit logs.",
                },
                {
                  icon: ShieldCheck,
                  title: "Informed Consent Before Intake",
                  desc: "Patients review data collection and sharing scope with optional audio readout before any clinical history is recorded.",
                },
                {
                  icon: AlertTriangle,
                  title: "No Autonomous Diagnosis",
                  desc: "AI outputs remain drafts requiring clinician review. Missing information is flagged rather than invented.",
                },
                {
                  icon: FileScan,
                  title: "Synthetic Demo Boundary",
                  desc: "No Aadhaar collection, no live ABDM submission, and no claims of production DPDP/ABDM certification.",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="p-5 rounded-xl bg-navy-800/80 border border-navy-700"
                  >
                    <Icon className="w-5 h-5 text-teal-300 mb-3" />
                    <h3 className="font-semibold text-white text-sm">{item.title}</h3>
                    <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-navy-950 text-slate-400 border-t border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
          <div className="flex items-center gap-4">
            <BrandLogo href="/" light size="sm" />
            <span className="text-xs text-slate-300 hidden sm:inline">
              Connecting Patients and Better Care.
            </span>
            <span className="text-xs text-slate-400">
              DEMO INTEGRATION – NOT CONNECTED TO LIVE ABDM
            </span>
          </div>
          <div className="flex items-center gap-6 text-xs">
            <Link href="/kiosk" className="hover:text-white transition-colors">
              Patient Kiosk
            </Link>
            <Link href="/login" className="hover:text-white transition-colors">
              Doctor Portal
            </Link>
            <Link href="/login" className="hover:text-white transition-colors">
              Admin Dashboard
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
