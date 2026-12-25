"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Leaf,
  Stethoscope,
  Volume2,
  VolumeX,
  AlertTriangle,
  Globe,
  UserPlus,
  UserCheck,
  ShieldCheck,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { DemoBanner } from "@/components/demo-banner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import {
  LANGUAGE_LABELS,
  SPEECH_LANG_MAP,
  UI_COPY,
  type SupportedLang,
} from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface FormState {
  fullName: string;
  age: string;
  dateOfBirth: string;
  gender: "MALE" | "FEMALE" | "OTHER";
  mobile: string;
  abhaId: string;
  isNewPatient: boolean;
}

export function KioskOnboarding() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [lang, setLang] = useState<SupportedLang>("en");
  const [form, setForm] = useState<FormState>({
    fullName: "",
    age: "",
    dateOfBirth: "",
    gender: "MALE",
    mobile: "",
    abhaId: "",
    isNewPatient: true,
  });
  const [consent, setConsent] = useState({
    dataCollection: false,
    purposeProcessing: false,
    historyRecording: false,
    documentProcessing: false,
    hospitalSharing: false,
  });
  const [audioPlayed, setAudioPlayed] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [declined, setDeclined] = useState(false);
  const [registeredId, setRegisteredId] = useState<string | null>(null);
  const [registeredMrn, setRegisteredMrn] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const t = UI_COPY[lang];
  const allConsented = Object.values(consent).every(Boolean);

  function speakText(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = SPEECH_LANG_MAP[lang];
    utter.rate = 0.92;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    setAudioPlayed(true);
    window.speechSynthesis.speak(utter);
  }

  function stopSpeaking() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }

  function fillDemoPatient() {
    setForm({
      fullName: "Aarav Joshi (Demo)",
      age: "46",
      dateOfBirth: "1980-05-15",
      gender: "MALE",
      mobile: "9820112233",
      abhaId: "91-5544-3322-1100",
      isNewPatient: true,
    });
    setError(null);
  }

  function handleStep1Next() {
    setError(null);
    if (form.fullName.trim().length < 2) {
      setError("Please enter the patient's full name.");
      return;
    }
    const ageNum = Number(form.age);
    if (!form.age || Number.isNaN(ageNum) || ageNum < 0 || ageNum > 120) {
      setError("Please enter a valid age between 0 and 120.");
      return;
    }
    if (!/^[0-9+\-\s]{7,15}$/.test(form.mobile.trim())) {
      setError("Please enter a valid demo mobile number (7–15 digits).");
      return;
    }
    setStep(2);
  }

  async function submitRegistrationAndConsent(consentStatus: "ACCEPTED" | "DECLINED") {
    setSubmitting(true);
    setError(null);
    stopSpeaking();
    try {
      let pid = registeredId;
      let mrn = registeredMrn;
      if (!pid) {
        const regRes = await fetch("/api/kiosk/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: form.fullName.trim(),
            age: Number(form.age),
            dateOfBirth: form.dateOfBirth || null,
            gender: form.gender,
            mobile: form.mobile.trim(),
            abhaId: form.abhaId.trim() || null,
            isNewPatient: form.isNewPatient,
            language: lang,
            kioskId: "KIOSK-01",
          }),
        });
        const regData = await regRes.json();
        if (!regRes.ok) {
          setError(regData.error || "Registration failed. Please check your details.");
          setSubmitting(false);
          return;
        }
        pid = regData.patient.id;
        mrn = regData.patient.mrn;
        setRegisteredId(pid);
        setRegisteredMrn(mrn);
      }

      const conRes = await fetch("/api/kiosk/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId: pid,
          language: lang,
          ...consent,
          status: consentStatus,
          audioPlayed,
        }),
      });
      if (!conRes.ok) {
        setError("Could not save consent record. Please try again.");
        setSubmitting(false);
        return;
      }

      if (consentStatus === "DECLINED") {
        setDeclined(true);
      } else {
        setStep(4);
      }
    } catch {
      setError("Network error while saving registration.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStartIntake(mode: "ALLOPATHIC" | "AYUSH") {
    if (!registeredId) return;
    setSubmitting(true);
    try {
      await fetch("/api/sessions/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId: registeredId, mode, language: lang }),
      });
      if (mode === "AYUSH") {
        router.push(`/kiosk/${registeredId}/ayush`);
      } else {
        router.push(`/kiosk/${registeredId}/interview`);
      }
    } catch {
      setError("Unable to start intake session.");
      setSubmitting(false);
    }
  }

  const progressPct = (step / 4) * 100;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <DemoBanner compact />

      <header className="bg-white border-b border-slate-200 h-16 px-4 sm:px-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <BrandLogo href="/" size="sm" />
          <span className="hidden sm:inline text-sm font-medium text-slate-500 border-l border-slate-200 pl-4">
            {t.kioskTitle}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {(["en", "hi", "gu"] as SupportedLang[]).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setLang(code)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors",
                lang === code
                  ? "bg-navy-800 text-white border-navy-800"
                  : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"
              )}
            >
              {code === "en" ? "EN" : code === "hi" ? "हिन्दी" : "ગુજરાતી"}
            </button>
          ))}
          <Link
            href="/"
            className="ml-2 text-xs font-medium text-slate-600 hover:text-navy-800 hidden sm:inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Exit
          </Link>
        </div>
      </header>

      {/* Progress Bar */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between text-xs font-semibold text-navy-800 mb-2">
            <span>
              {t.stepLabel} {step} / 4
            </span>
            <span className="text-teal-700">{Math.round(progressPct)}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
            <div
              className="h-full bg-teal-600 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      <main className="flex-1 px-4 sm:px-6 py-8">
        <div className="max-w-4xl mx-auto">
          {declined ? (
            <Card className="p-8 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-7 h-7" />
              </div>
              <h1 className="text-2xl font-bold text-navy-900">{t.declinedTitle}</h1>
              <p className="text-slate-600 max-w-md mx-auto">{t.declinedBody}</p>
              <div className="pt-2 flex justify-center gap-3">
                <Button variant="outline" size="lg" onClick={() => setDeclined(false)}>
                  {t.back}
                </Button>
                <Link
                  href="/"
                  className="inline-flex items-center justify-center h-12 px-6 rounded-lg bg-navy-800 text-white font-medium"
                >
                  Return to Home
                </Link>
              </div>
            </Card>
          ) : (
            <Card className="shadow-elevated">
              <CardContent className="p-6 sm:p-8 space-y-6">
                {error && (
                  <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    {error}
                  </div>
                )}

                {/* STEP 1: Identification */}
                {step === 1 && (
                  <div className="space-y-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h1 className="text-2xl font-bold text-navy-900">{t.step1Title}</h1>
                        <p className="text-slate-600 mt-1">{t.step1Subtitle}</p>
                      </div>
                      <Button variant="subtle" size="sm" onClick={fillDemoPatient}>
                        Fill Demo Patient
                      </Button>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, isNewPatient: true })}
                        className={cn(
                          "touch-btn p-4 rounded-xl border-2 text-left flex items-center gap-3 transition-colors",
                          form.isNewPatient
                            ? "border-teal-600 bg-teal-50/70 text-navy-900"
                            : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                        )}
                      >
                        <UserPlus className="w-6 h-6 text-teal-600 shrink-0" />
                        <span className="font-semibold text-base">{t.newPatient}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, isNewPatient: false })}
                        className={cn(
                          "touch-btn p-4 rounded-xl border-2 text-left flex items-center gap-3 transition-colors",
                          !form.isNewPatient
                            ? "border-teal-600 bg-teal-50/70 text-navy-900"
                            : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                        )}
                      >
                        <UserCheck className="w-6 h-6 text-teal-600 shrink-0" />
                        <span className="font-semibold text-base">{t.existingPatient}</span>
                      </button>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-5">
                      <div className="space-y-1.5 sm:col-span-2">
                        <label htmlFor="fullName" className="text-sm font-semibold text-navy-800">
                          {t.fullName} *
                        </label>
                        <Input
                          id="fullName"
                          className="h-12 text-base"
                          placeholder="e.g., Suresh Nair (Demo)"
                          value={form.fullName}
                          onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="age" className="text-sm font-semibold text-navy-800">
                          {t.age} *
                        </label>
                        <Input
                          id="age"
                          type="number"
                          min={0}
                          max={120}
                          className="h-12 text-base"
                          placeholder="46"
                          value={form.age}
                          onChange={(e) => setForm({ ...form, age: e.target.value })}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="dob" className="text-sm font-semibold text-navy-800">
                          {t.dob}
                        </label>
                        <Input
                          id="dob"
                          type="date"
                          className="h-12 text-base"
                          value={form.dateOfBirth}
                          onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="gender" className="text-sm font-semibold text-navy-800">
                          {t.gender} *
                        </label>
                        <Select
                          id="gender"
                          className="h-12 text-base"
                          value={form.gender}
                          onChange={(e) =>
                            setForm({ ...form, gender: e.target.value as FormState["gender"] })
                          }
                        >
                          <option value="MALE">{t.male}</option>
                          <option value="FEMALE">{t.female}</option>
                          <option value="OTHER">{t.other}</option>
                        </Select>
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="mobile" className="text-sm font-semibold text-navy-800">
                          {t.mobile} *
                        </label>
                        <Input
                          id="mobile"
                          type="tel"
                          className="h-12 text-base"
                          placeholder="9820112233"
                          value={form.mobile}
                          onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                        />
                      </div>

                      <div className="space-y-1.5 sm:col-span-2">
                        <label htmlFor="abhaId" className="text-sm font-semibold text-navy-800">
                          {t.abhaLabel}
                        </label>
                        <Input
                          id="abhaId"
                          className="h-12 text-base"
                          placeholder="91-XXXX-XXXX-XXXX"
                          value={form.abhaId}
                          onChange={(e) => setForm({ ...form, abhaId: e.target.value })}
                        />
                        <p className="text-xs text-slate-500">{t.abhaHint}</p>
                      </div>
                    </div>

                    <div className="flex justify-end pt-2">
                      <Button size="xl" variant="secondary" onClick={handleStep1Next}>
                        {t.next}
                        <ArrowRight className="w-5 h-5" />
                      </Button>
                    </div>
                  </div>
                )}

                {/* STEP 2: Language selection */}
                {step === 2 && (
                  <div className="space-y-6">
                    <div>
                      <h1 className="text-2xl font-bold text-navy-900 flex items-center gap-2.5">
                        <Globe className="w-6 h-6 text-teal-600" />
                        {t.step2Title}
                      </h1>
                      <p className="text-slate-600 mt-1">{t.step2Subtitle}</p>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-4">
                      {(["en", "hi", "gu"] as SupportedLang[]).map((code) => {
                        const info = LANGUAGE_LABELS[code];
                        return (
                          <button
                            key={code}
                            type="button"
                            onClick={() => setLang(code)}
                            className={cn(
                              "p-6 rounded-2xl border-2 text-left transition-all flex flex-col gap-2 min-h-[140px] justify-between",
                              lang === code
                                ? "border-teal-600 bg-teal-50 shadow-sm"
                                : "border-slate-200 bg-white hover:border-teal-300"
                            )}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-2xl font-bold text-navy-900">
                                {info.native}
                              </span>
                              {lang === code && (
                                <CheckCircle2 className="w-6 h-6 text-teal-600" />
                              )}
                            </div>
                            <div>
                              <div className="text-sm font-medium text-slate-700">
                                {info.english}
                              </div>
                              <div className="text-xs text-slate-500 mt-0.5">{info.desc}</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <Button variant="outline" size="lg" onClick={() => setStep(1)}>
                        <ArrowLeft className="w-4 h-4" />
                        {t.back}
                      </Button>
                      <Button size="xl" variant="secondary" onClick={() => setStep(3)}>
                        {t.next}
                        <ArrowRight className="w-5 h-5" />
                      </Button>
                    </div>
                  </div>
                )}

                {/* STEP 3: Informed Consent */}
                {step === 3 && (
                  <div className="space-y-6">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <h1 className="text-2xl font-bold text-navy-900 flex items-center gap-2.5">
                          <ShieldCheck className="w-6 h-6 text-teal-600" />
                          {t.step3Title}
                        </h1>
                        <p className="text-slate-600 mt-1">{t.step3Subtitle}</p>
                      </div>
                      <Button
                        type="button"
                        variant={speaking ? "destructive" : "subtle"}
                        size="lg"
                        onClick={() => (speaking ? stopSpeaking() : speakText(t.consentAudioText))}
                      >
                        {speaking ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                        {speaking ? t.stopAudio : t.listenAudio}
                      </Button>
                    </div>

                    <div className="p-4 rounded-xl bg-navy-50 border border-navy-100 text-navy-900 text-base leading-relaxed">
                      {t.consentIntro}
                    </div>

                    <div className="space-y-3">
                      {(Object.keys(t.consentItems) as (keyof typeof consent)[]).map((key) => (
                        <label
                          key={key}
                          className={cn(
                            "flex items-start gap-3.5 p-4 rounded-xl border-2 cursor-pointer transition-colors",
                            consent[key]
                              ? "border-teal-600 bg-teal-50/50"
                              : "border-slate-200 bg-white hover:border-slate-300"
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={consent[key]}
                            onChange={(e) =>
                              setConsent({ ...consent, [key]: e.target.checked })
                            }
                            className="mt-1 h-5 w-5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                          />
                          <span className="text-sm sm:text-base text-navy-900 leading-snug">
                            {t.consentItems[key]}
                          </span>
                        </label>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <Button
                        variant="outline"
                        size="lg"
                        onClick={() => {
                          stopSpeaking();
                          setStep(2);
                        }}
                      >
                        <ArrowLeft className="w-4 h-4" />
                        {t.back}
                      </Button>
                      <div className="flex flex-wrap items-center gap-3">
                        <Button
                          variant="ghost"
                          size="lg"
                          className="text-red-700 hover:bg-red-50"
                          disabled={submitting}
                          onClick={() => submitRegistrationAndConsent("DECLINED")}
                        >
                          {t.declineConsent}
                        </Button>
                        <Button
                          variant="secondary"
                          size="xl"
                          disabled={!allConsented || submitting}
                          onClick={() => submitRegistrationAndConsent("ACCEPTED")}
                        >
                          <CheckCircle2 className="w-5 h-5" />
                          {submitting ? "Saving..." : t.acceptConsent}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 4: Confirmation & Mode Selection */}
                {step === 4 && (
                  <div className="space-y-6">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h1 className="text-2xl font-bold text-navy-900 flex items-center gap-2.5">
                          <ClipboardCheck className="w-6 h-6 text-teal-600" />
                          {t.step4Title}
                        </h1>
                        <p className="text-slate-600 mt-1">{t.step4Subtitle}</p>
                      </div>
                      {registeredMrn && (
                        <span className="px-3 py-1.5 rounded-full bg-navy-800 text-white text-xs font-mono font-semibold">
                          MRN: {registeredMrn}
                        </span>
                      )}
                    </div>

                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 p-5 rounded-xl bg-slate-50 border border-slate-200 text-sm">
                      <div>
                        <span className="text-slate-500 block text-xs uppercase font-semibold">
                          {t.fullName}
                        </span>
                        <span className="font-semibold text-navy-900 text-base">
                          {form.fullName}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-xs uppercase font-semibold">
                          {t.age} / {t.gender}
                        </span>
                        <span className="font-semibold text-navy-900 text-base">
                          {form.age} yrs / {form.gender}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-xs uppercase font-semibold">
                          {t.mobile}
                        </span>
                        <span className="font-semibold text-navy-900 text-base">{form.mobile}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-xs uppercase font-semibold">
                          Language
                        </span>
                        <span className="font-semibold text-navy-900 text-base">
                          {LANGUAGE_LABELS[lang].native} ({LANGUAGE_LABELS[lang].english})
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-xs uppercase font-semibold">
                          Visit Type
                        </span>
                        <span className="font-semibold text-navy-900 text-base">
                          {form.isNewPatient ? t.newPatient : t.existingPatient}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-xs uppercase font-semibold">
                          ABHA ID (Demo)
                        </span>
                        <span className="font-semibold text-navy-900 text-base">
                          {form.abhaId || "Not provided"}
                        </span>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4 pt-2">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleStartIntake("ALLOPATHIC")}
                        className="p-6 rounded-2xl border-2 border-teal-600 bg-teal-600 text-white hover:bg-teal-700 transition-colors text-left flex flex-col justify-between min-h-[148px] shadow-card"
                      >
                        <Stethoscope className="w-8 h-8 text-teal-100" />
                        <div>
                          <div className="text-xl font-bold">{t.startAllopathic}</div>
                          <div className="text-sm text-teal-100 mt-1">
                            {t.uploadDocsLater}
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleStartIntake("AYUSH")}
                        className="p-6 rounded-2xl border-2 border-navy-200 bg-white text-navy-900 hover:border-teal-500 hover:bg-teal-50/30 transition-colors text-left flex flex-col justify-between min-h-[148px]"
                      >
                        <Leaf className="w-8 h-8 text-teal-700" />
                        <div>
                          <div className="text-xl font-bold">{t.startAyush}</div>
                          <div className="text-sm text-slate-600 mt-1">
                            Optional separate Dashavidha Pariksha &amp; Ahara-Vihara intake.
                          </div>
                        </div>
                      </button>
                    </div>

                    <div className="flex justify-start">
                      <Button variant="outline" onClick={() => setStep(1)}>
                        <ArrowLeft className="w-4 h-4" />
                        {t.edit}
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
