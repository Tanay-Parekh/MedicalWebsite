"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Circle,
  FileUp,
  HelpCircle,
  Mic,
  MicOff,
  Send,
  ShieldAlert,
  Volume2,
  Sparkles,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { DemoBanner } from "@/components/demo-banner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import { SPEECH_LANG_MAP, UI_COPY, type SupportedLang } from "@/lib/i18n";
import { ALL_SECTIONS, getSectionLabel, type ClinicalSectionKey } from "@/lib/ai/interview-engine";
import { cn, safeJsonParse } from "@/lib/utils";

interface MessageItem {
  id: string;
  role: string;
  content: string;
  language: string;
  inputMode: string;
  quickOptionsJson?: string | null;
}

interface HistoryFieldItem {
  id: string;
  section: string;
  fieldKey: string;
  label: string;
  value: string;
  status: string;
}

interface AlertItem {
  id: string;
  ruleCode: string;
  severity: string;
  title: string;
  guidanceMessage: string;
  status: string;
  triggerSymptomsJson?: string;
}

interface CompletenessState {
  score: number;
  completedSections: ClinicalSectionKey[];
  missingSections: ClinicalSectionKey[];
  clarificationSections: ClinicalSectionKey[];
}

declare global {
  interface Window {
    SpeechRecognition?: new () => {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      onerror: (() => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    };
    webkitSpeechRecognition?: Window["SpeechRecognition"];
  }
}

export function KioskInterview({
  patient,
  initialSession,
  initialCompleteness,
  geminiEnabled,
}: {
  patient: { id: string; mrn: string; fullName: string; language: string };
  initialSession: {
    id: string;
    status: string;
    pathway: string;
    completenessScore: number;
    aiEngineUsed: string;
    messages: MessageItem[];
    historyFields: HistoryFieldItem[];
    alerts: AlertItem[];
  };
  initialCompleteness: CompletenessState;
  geminiEnabled: boolean;
}) {
  const router = useRouter();
  const [lang, setLang] = useState<SupportedLang>(
    (["en", "hi", "gu"].includes(patient.language) ? patient.language : "en") as SupportedLang
  );
  const [messages, setMessages] = useState<MessageItem[]>(initialSession.messages);
  const [historyFields, setHistoryFields] = useState<HistoryFieldItem[]>(
    initialSession.historyFields
  );
  const [pathway, setPathway] = useState(initialSession.pathway);
  const [sessionStatus, setSessionStatus] = useState(initialSession.status);
  const [completeness, setCompleteness] = useState<CompletenessState>(initialCompleteness);
  const [activeAlert, setActiveAlert] = useState<AlertItem | null>(
    initialSession.alerts.find((a) => a.status === "ACTIVE") || initialSession.alerts[0] || null
  );
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [isComplete, setIsComplete] = useState(initialSession.status === "COMPLETED");
  const [error, setError] = useState<string | null>(null);
  const [sttSupported, setSttSupported] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const t = UI_COPY[lang];

  useEffect(() => {
    setSttSupported(
      typeof window !== "undefined" &&
        Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
    );
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, sending]);

  const lastAssistantMsg = [...messages].reverse().find((m) => m.role === "ASSISTANT");
  const quickOptions = lastAssistantMsg
    ? safeJsonParse<string[]>(lastAssistantMsg.quickOptionsJson, [])
    : [];

  function speakQuestion(text?: string) {
    const content = text || lastAssistantMsg?.content;
    if (!content || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(content);
    utter.lang = SPEECH_LANG_MAP[lang];
    utter.rate = 0.94;
    window.speechSynthesis.speak(utter);
  }

  function startVoiceInput() {
    if (typeof window === "undefined") return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setError("Voice input is not supported in this browser. Please type or tap an option.");
      return;
    }
    const rec = new SR();
    rec.lang = SPEECH_LANG_MAP[lang];
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    setListening(true);
    setError(null);
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        setInput(transcript);
      }
      setListening(false);
    };
    rec.onerror = () => {
      setListening(false);
      setError("Could not capture speech. Please try again or type your response.");
    };
    rec.onend = () => setListening(false);
    rec.start();
  }

  async function sendAnswer(text: string, inputMode: "TEXT" | "VOICE" | "TAP") {
    const trimmed = text.trim();
    if (!trimmed || sending || sessionStatus === "PAUSED_EMERGENCY") return;
    setSending(true);
    setError(null);

    try {
      const res = await fetch(`/api/sessions/${initialSession.id}/message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: trimmed, inputMode, language: lang }),
      });
      const data = await res.json();

      if (data.emergencyTriggered) {
        setSessionStatus("PAUSED_EMERGENCY");
        setActiveAlert(data.alert);
        if (data.messages) setMessages(data.messages);
        setInput("");
        setSending(false);
        return;
      }

      if (!res.ok) {
        setError(data.error || "Unable to send response");
        setSending(false);
        return;
      }

      setMessages(data.messages);
      setHistoryFields(data.historyFields);
      setCompleteness(data.completeness);
      setPathway(data.session.pathway);
      setIsComplete(Boolean(data.isComplete));
      setInput("");
    } catch {
      setError("Connection error. Please try again.");
    } finally {
      setSending(false);
    }
  }

  async function handleFinishAndGenerateSummary() {
    setSending(true);
    try {
      await fetch(`/api/sessions/${initialSession.id}/complete`, { method: "POST" });
      router.push(`/kiosk/${patient.id}/complete`);
    } catch {
      setError("Could not finalize summary.");
      setSending(false);
    }
  }

  const isEmergencyPaused = sessionStatus === "PAUSED_EMERGENCY" && activeAlert;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <DemoBanner compact />

      <header className="bg-white border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <BrandLogo href="/" size="sm" />
          <div className="hidden sm:block border-l border-slate-200 pl-3 min-w-0">
            <div className="text-sm font-semibold text-navy-900 truncate">{patient.fullName}</div>
            <div className="text-xs text-slate-500">
              {patient.mrn} • Pathway:{" "}
              <span className="font-medium text-teal-700">{pathway.replace("_", " ")}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Badge variant={geminiEnabled ? "teal" : "muted"} className="hidden md:inline-flex">
            <Sparkles className="w-3 h-3" />
            {geminiEnabled ? "Gemini API Active" : "Demo AI Fallback"}
          </Badge>
          {(["en", "hi", "gu"] as SupportedLang[]).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setLang(code)}
              className={cn(
                "px-2.5 py-1 rounded-md text-xs font-semibold border",
                lang === code
                  ? "bg-navy-800 text-white border-navy-800"
                  : "bg-white text-slate-600 border-slate-300"
              )}
            >
              {code === "en" ? "EN" : code === "hi" ? "हि" : "ગુ"}
            </button>
          ))}
        </div>
      </header>

      {/* Emergency Lockout Overlay */}
      {isEmergencyPaused && (
        <div
          className="fixed inset-0 z-50 bg-red-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
        >
          <div className="max-w-xl w-full bg-white rounded-2xl border-4 border-red-600 shadow-2xl overflow-hidden">
            <div className="bg-red-600 text-white px-6 py-4 flex items-center gap-3">
              <ShieldAlert className="w-8 h-8 shrink-0" />
              <div>
                <h2 className="text-xl font-bold">{t.emergencyTitle}</h2>
                <p className="text-xs text-red-100 font-medium">
                  Rule: {activeAlert.ruleCode} • Priority: {activeAlert.severity}
                </p>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 font-medium text-base leading-relaxed">
                {activeAlert.guidanceMessage || t.emergencyNotice}
              </div>
              <p className="text-sm text-slate-600">{t.emergencyFooter}</p>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-100 text-red-800 text-xs font-bold">
                  <AlertTriangle className="w-4 h-4" />
                  {t.callStaffHelp}
                </span>
                <Link
                  href={`/kiosk/${patient.id}/complete`}
                  className="inline-flex items-center justify-center h-11 px-5 rounded-lg bg-navy-800 text-white text-sm font-semibold hover:bg-navy-700"
                >
                  View Emergency Triage Token
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 grid lg:grid-cols-12 gap-6 min-h-0">
        {/* Conversation Panel */}
        <section className="lg:col-span-8 flex flex-col bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden min-h-[540px] max-h-[calc(100vh-140px)]">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
            <h1 className="font-semibold text-navy-900 text-sm sm:text-base">
              {t.interviewTitle}
            </h1>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => speakQuestion()}
            >
              <Volume2 className="w-4 h-4 text-teal-600" />
              {t.repeatQuestion}
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={cn(
                  "flex",
                  m.role === "PATIENT" ? "justify-end" : m.role === "SYSTEM" ? "justify-center" : "justify-start"
                )}
              >
                {m.role === "SYSTEM" ? (
                  <div className="max-w-lg px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    {m.content}
                  </div>
                ) : (
                  <div
                    className={cn(
                      "max-w-[85%] rounded-2xl px-4 py-3 text-sm sm:text-base leading-relaxed shadow-sm",
                      m.role === "PATIENT"
                        ? "bg-navy-800 text-white rounded-br-sm"
                        : "bg-slate-100 text-navy-900 border border-slate-200 rounded-bl-sm"
                    )}
                  >
                    <p>{m.content}</p>
                    {m.role === "PATIENT" && (
                      <div className="text-[10px] text-slate-300 mt-1 text-right uppercase">
                        {m.inputMode}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
            {sending && (
              <div className="flex justify-start">
                <div className="bg-slate-100 border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-500">
                  Analyzing response...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick-tap options + Input bar */}
          <div className="border-t border-slate-200 bg-slate-50/80 p-4 space-y-3">
            {error && (
              <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {error}
              </div>
            )}

            {!isComplete && !isEmergencyPaused && quickOptions.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {quickOptions.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    disabled={sending}
                    onClick={() => sendAnswer(opt, "TAP")}
                    className="touch-btn px-4 py-2 rounded-xl bg-white border-2 border-teal-200 text-navy-900 text-sm font-medium hover:border-teal-500 hover:bg-teal-50 transition-colors"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}

            {isComplete ? (
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="flex items-center gap-2 text-emerald-900 text-sm font-semibold">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  Interview complete! Proceed to upload past prescriptions or lab reports.
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/kiosk/${patient.id}/documents`}
                    className="inline-flex items-center gap-2 h-11 px-4 rounded-lg bg-white border border-slate-300 text-navy-800 text-sm font-semibold hover:bg-slate-50"
                  >
                    <FileUp className="w-4 h-4 text-teal-600" />
                    {t.proceedToDocuments}
                  </Link>
                  <Button variant="secondary" size="lg" onClick={handleFinishAndGenerateSummary}>
                    {t.finishIntake}
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendAnswer(input, "TEXT");
                }}
                className="flex items-end gap-2"
              >
                <Textarea
                  rows={1}
                  className="min-h-[48px] max-h-28 resize-none text-base"
                  placeholder={t.typePlaceholder}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      sendAnswer(input, "TEXT");
                    }
                  }}
                  disabled={sending || Boolean(isEmergencyPaused)}
                />
                {sttSupported && (
                  <Button
                    type="button"
                    variant={listening ? "destructive" : "outline"}
                    size="lg"
                    className="h-12 shrink-0"
                    onClick={startVoiceInput}
                    title={listening ? t.listening : t.speak}
                  >
                    {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5 text-teal-600" />}
                  </Button>
                )}
                <Button
                  type="submit"
                  variant="secondary"
                  size="lg"
                  className="h-12 px-5 shrink-0"
                  disabled={sending || !input.trim() || Boolean(isEmergencyPaused)}
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">{t.send}</span>
                </Button>
              </form>
            )}
          </div>
        </section>

        {/* Clinical Completeness Tracker */}
        <aside className="lg:col-span-4 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">{t.completenessTitle}</CardTitle>
                <span className="text-lg font-bold text-teal-700">{completeness.score}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden mt-2">
                <div
                  className="h-full bg-teal-600 transition-all duration-300"
                  style={{ width: `${completeness.score}%` }}
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-2 pt-3">
              {ALL_SECTIONS.map((sec) => {
                const done = completeness.completedSections.includes(sec);
                const unclear = completeness.clarificationSections.includes(sec);
                const count = historyFields.filter((f) => f.section === sec).length;
                return (
                  <div
                    key={sec}
                    className={cn(
                      "flex items-center justify-between px-3 py-2 rounded-lg text-xs border",
                      unclear
                        ? "bg-amber-50 border-amber-200 text-amber-900"
                        : done
                        ? "bg-teal-50/70 border-teal-200 text-navy-900"
                        : "bg-slate-50 border-slate-200 text-slate-500"
                    )}
                  >
                    <span className="flex items-center gap-2 font-medium">
                      {unclear ? (
                        <HelpCircle className="w-4 h-4 text-amber-600 shrink-0" />
                      ) : done ? (
                        <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-300 shrink-0" />
                      )}
                      {getSectionLabel(sec)}
                    </span>
                    <span className="text-[11px] font-medium">
                      {unclear ? "Clarify" : done ? `${count} item${count > 1 ? "s" : ""}` : "Missing"}
                    </span>
                  </div>
                );
              })}

              <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
                <Link
                  href={`/kiosk/${patient.id}/documents`}
                  className="w-full inline-flex items-center justify-center gap-2 h-11 rounded-lg border border-slate-300 bg-white text-sm font-medium text-navy-800 hover:bg-slate-50"
                >
                  <FileUp className="w-4 h-4 text-teal-600" />
                  {t.proceedToDocuments}
                </Link>
                <Button
                  variant="default"
                  size="lg"
                  className="w-full"
                  onClick={handleFinishAndGenerateSummary}
                  disabled={sending || historyFields.length === 0}
                >
                  Generate Summary &amp; Finish
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="py-3">
              <CardTitle className="text-xs uppercase tracking-wider text-slate-500">
                Safety Notice
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-slate-600 leading-relaxed pt-3">
              Try entering <strong>&quot;chest pain with breathlessness&quot;</strong> to test the
              deterministic emergency red-flag escalation engine. This system never diagnoses or
              prescribes.
            </CardContent>
          </Card>
        </aside>
      </main>
    </div>
  );
}
