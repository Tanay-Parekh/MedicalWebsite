"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Code2,
  Edit3,
  ExternalLink,
  FileText,
  History,
  Leaf,
  MessageSquare,
  Save,
  Send,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { cn, formatDateTime, safeJsonParse } from "@/lib/utils";
import type { SummarySection } from "@/lib/ai/summary-generator";

interface ExtractedEntity {
  id: string;
  category: string;
  name: string;
  value: string;
  dosage: string | null;
  frequency: string | null;
  unit: string | null;
  referenceRange: string | null;
  isAbnormal: boolean | null;
  confidence: number | null;
  verificationStatus: string;
  originalValue: string | null;
}

interface UploadedDoc {
  id: string;
  docType: string;
  fileName: string;
  mimeType: string;
  docDate: string | null;
  ocrMode: string;
  ocrStatus: string;
  rawText: string | null;
  entities: ExtractedEntity[];
}

interface TimelineEvt {
  id: string;
  eventDate: string | null;
  dateKnown: boolean;
  eventType: string;
  title: string;
  description: string;
  sourceDocId: string | null;
  sourceLabel: string | null;
}

interface SummaryRec {
  id: string;
  status: string;
  contentJson: string;
  missingJson: string;
  alertsJson: string;
  generatedBy: string;
  reviewNotes: string | null;
  reviewedAt: string | Date | null;
  fhirBundleJson: string | null;
  abdmSyncStatus: string;
  abdmSyncedAt: string | Date | null;
  version: number;
  reviewedBy: { name: string; role: string } | null;
}

interface PatientDetail {
  id: string;
  mrn: string;
  fullName: string;
  age: number;
  dateOfBirth: string | null;
  gender: string;
  mobile: string;
  abhaId: string | null;
  language: string;
  status: string;
  priority: string;
  isNewPatient: boolean;
  chiefSummary: string | null;
  registeredAt: string | Date;
  consents: { status: string; language: string; audioPlayed: boolean; consentedAt: string | Date }[];
  sessions: {
    id: string;
    mode: string;
    status: string;
    pathway: string;
    completenessScore: number;
    messages: { id: string; role: string; content: string; inputMode: string }[];
    ayushAssessment: Record<string, string | null> | null;
  }[];
  historyFields: {
    id: string;
    section: string;
    label: string;
    value: string;
    status: string;
    source: string;
  }[];
  documents: UploadedDoc[];
  timelineEvents: TimelineEvt[];
  summaries: SummaryRec[];
  emergencyAlerts: {
    id: string;
    ruleCode: string;
    severity: string;
    title: string;
    guidanceMessage: string;
    status: string;
  }[];
  reviews: {
    id: string;
    action: string;
    notes: string | null;
    createdAt: string | Date;
    doctor: { name: string; role: string };
  }[];
}

interface AuditItem {
  id: string;
  actorName: string;
  actorRole: string;
  action: string;
  resourceType: string;
  createdAt: string | Date;
}

type TabKey = "summary" | "documents" | "timeline" | "interview" | "fhir" | "audit";

export function PatientRecordView({
  initialPatient,
  initialAuditLogs,
}: {
  initialPatient: PatientDetail;
  initialAuditLogs: AuditItem[];
}) {
  const [patient, setPatient] = useState(initialPatient);
  const [tab, setTab] = useState<TabKey>("summary");
  const summaryRec = patient.summaries[0] || null;
  const [summaryState, setSummaryState] = useState<SummaryRec | null>(summaryRec);
  const [sections, setSections] = useState<SummarySection[]>(
    summaryRec ? safeJsonParse<SummarySection[]>(summaryRec.contentJson, []) : []
  );
  const [editing, setEditing] = useState(false);
  const [reviewNote, setReviewNote] = useState(summaryRec?.reviewNotes || "");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [editingEntityId, setEditingEntityId] = useState<string | null>(null);
  const [entityDraft, setEntityDraft] = useState("");
  const [previewDocId, setPreviewDocId] = useState<string | null>(
    patient.documents[0]?.id ?? null
  );

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  async function runSummaryAction(
    action:
      | "REVIEWED"
      | "EDITED"
      | "APPROVED"
      | "REJECTED"
      | "RETURNED_CLARIFICATION"
      | "CONSULTATION_COMPLETED",
    includeSections = false
  ) {
    if (!summaryState) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/summaries/${summaryState.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          notes: reviewNote || undefined,
          sections: includeSections ? sections : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Action failed");
        return;
      }
      setSummaryState(data.summary);
      setSections(safeJsonParse<SummarySection[]>(data.summary.contentJson, sections));
      if (action === "APPROVED") {
        setPatient((p) => ({ ...p, status: "IN_CONSULTATION" }));
      } else if (action === "RETURNED_CLARIFICATION") {
        setPatient((p) => ({ ...p, status: "RETURNED_CLARIFICATION" }));
      } else if (action === "CONSULTATION_COMPLETED") {
        setPatient((p) => ({ ...p, status: "COMPLETED" }));
      }
      setEditing(false);
      notify(`Clinical record updated: ${action.replace("_", " ")}`);
    } finally {
      setBusy(false);
    }
  }

  async function verifyEntity(
    entityId: string,
    verificationStatus: "VERIFIED" | "CORRECTED" | "REJECTED",
    valueOverride?: string
  ) {
    setBusy(true);
    try {
      const res = await fetch(`/api/entities/${entityId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          verificationStatus,
          value: valueOverride,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Could not update entity");
        return;
      }
      setPatient((prev) => ({
        ...prev,
        documents: prev.documents.map((doc) => ({
          ...doc,
          entities: doc.entities.map((e) => (e.id === entityId ? data.entity : e)),
        })),
      }));
      setEditingEntityId(null);
      notify(`OCR field marked ${verificationStatus}`);
    } finally {
      setBusy(false);
    }
  }

  async function submitAbdmDemo() {
    if (!summaryState) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/summaries/${summaryState.id}/abdm-demo`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok) {
        setSummaryState((s) =>
          s ? { ...s, abdmSyncStatus: "DEMO_SUBMITTED", abdmSyncedAt: data.syncedAt } : s
        );
        notify(`Mock FHIR bundle submitted (TXN: ${data.transactionId})`);
      }
    } finally {
      setBusy(false);
    }
  }

  const missingList = summaryState ? safeJsonParse<string[]>(summaryState.missingJson, []) : [];
  const activeAlerts = patient.emergencyAlerts.filter((a) => a.status === "ACTIVE");
  const allopathicSession = patient.sessions.find((s) => s.mode === "ALLOPATHIC") || null;
  const ayushSession = patient.sessions.find((s) => s.mode === "AYUSH") || null;
  const previewDoc = patient.documents.find((d) => d.id === previewDocId) || null;
  const conflictWarnings = summaryState
    ? safeJsonParse<string[]>(summaryState.alertsJson, []).filter((line) =>
        line.startsWith("[CONFLICT]")
      )
    : [];

  const tabs: { key: TabKey; label: string; icon: typeof FileText; count?: number }[] = [
    { key: "summary", label: "Clinical Summary", icon: ClipboardCheck },
    { key: "documents", label: "Documents & OCR", icon: FileText, count: patient.documents.length },
    { key: "timeline", label: "Medical Timeline", icon: Clock, count: patient.timelineEvents.length },
    { key: "interview", label: "History & Interview", icon: MessageSquare },
    { key: "fhir", label: "FHIR / ABDM Demo", icon: Code2 },
    { key: "audit", label: "Audit Trail", icon: History, count: initialAuditLogs.length + patient.reviews.length },
  ];

  return (
    <div className="space-y-5">
      {/* Top Back Link */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/doctor"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-800"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Doctor Queue
        </Link>
        {toast && (
          <div className="px-3.5 py-2 rounded-lg bg-navy-900 text-white text-xs font-medium shadow-md flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-teal-300" />
            {toast}
          </div>
        )}
      </div>

      {/* Patient Banner */}
      <Card>
        <CardContent className="p-5 flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-navy-900">{patient.fullName}</h1>
              <Badge variant={patient.priority === "EMERGENCY" ? "danger" : patient.priority === "URGENT" ? "warning" : "muted"}>
                {patient.priority}
              </Badge>
              <Badge variant={patient.status === "COMPLETED" ? "success" : "teal"}>
                {patient.status.replace("_", " ")}
              </Badge>
            </div>
            <div className="text-sm text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
              <span className="font-mono font-medium text-navy-800">{patient.mrn}</span>
              <span>{patient.age} years / {patient.gender}</span>
              <span>Mobile (Demo): {patient.mobile}</span>
              <span>Lang: {patient.language.toUpperCase()}</span>
              <span>ABHA (Demo): {patient.abhaId || "Not provided"}</span>
            </div>
            {patient.consents[0] && (
              <div className="text-xs text-emerald-700 inline-flex items-center gap-1 pt-0.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                Consent {patient.consents[0].status} ({patient.consents[0].language.toUpperCase()})
                {patient.consents[0].audioPlayed ? " • Audio readout used" : ""}
              </div>
            )}
          </div>

          {/* Primary Clinical Action Bar */}
          {summaryState && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => runSummaryAction("REVIEWED")}
              >
                Mark Reviewed
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => runSummaryAction("RETURNED_CLARIFICATION")}
              >
                Return for Clarification
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={busy}
                onClick={() => runSummaryAction("APPROVED", editing)}
              >
                <CheckCircle2 className="w-4 h-4" />
                Confirm History
              </Button>
              <Button
                variant="default"
                size="sm"
                disabled={busy}
                onClick={() => runSummaryAction("CONSULTATION_COMPLETED")}
              >
                Mark Consultation Completed
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Active Emergency Alert Box */}
      {activeAlerts.length > 0 && (
        <div className="rounded-xl bg-red-50 border-2 border-red-300 p-4 space-y-2">
          {activeAlerts.map((a) => (
            <div key={a.id} className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-red-900 text-sm">
                    {a.title} ({a.ruleCode})
                  </div>
                  <div className="text-xs text-red-800 mt-0.5">{a.guidanceMessage}</div>
                </div>
              </div>
              <Link
                href="/doctor/alerts"
                className="text-xs font-semibold text-red-700 underline hover:text-red-900"
              >
                Manage in Alerts Console
              </Link>
            </div>
          ))}
        </div>
      )}

      {/* Tab Bar */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={cn(
                "inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors",
                tab === t.key
                  ? "bg-navy-800 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-200/70"
              )}
            >
              <Icon className="w-4 h-4" />
              {t.label}
              {t.count !== undefined && (
                <span
                  className={cn(
                    "px-1.5 py-0.5 rounded-full text-[11px]",
                    tab === t.key ? "bg-teal-500 text-white" : "bg-slate-200 text-slate-700"
                  )}
                >
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: 13-Section AI Clinical Summary */}
      {tab === "summary" && (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 space-y-4">
            {!summaryState ? (
              <Card className="p-8 text-center text-slate-500 text-sm">
                No structured summary generated yet for this patient.
                {ayushSession?.ayushAssessment && " See the History & Interview tab for AYUSH assessment."}
              </Card>
            ) : (
              <Card>
                <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      Structured Clinical Summary (v{summaryState.version})
                      <Badge
                        variant={
                          summaryState.status === "APPROVED"
                            ? "success"
                            : summaryState.status === "REJECTED"
                            ? "danger"
                            : "warning"
                        }
                      >
                        {summaryState.status}
                      </Badge>
                    </CardTitle>
                    <CardDescription className="text-xs mt-1">
                      Draft generated by {summaryState.generatedBy} — does NOT contain autonomous
                      diagnoses or prescriptions.
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    {editing ? (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSections(safeJsonParse<SummarySection[]>(summaryState.contentJson, []));
                            setEditing(false);
                          }}
                        >
                          Cancel
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={busy}
                          onClick={() => runSummaryAction("EDITED", true)}
                        >
                          <Save className="w-3.5 h-3.5" />
                          Save Edits
                        </Button>
                      </>
                    ) : (
                      <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit Summary
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {sections.map((sec, idx) => (
                    <div
                      key={sec.key}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-navy-900">{sec.title}</h3>
                        <div className="flex items-center gap-1.5">
                          <Badge variant="muted" className="text-[10px]">
                            Source: {sec.source}
                          </Badge>
                          <Badge
                            variant={
                              sec.verificationStatus === "VERIFIED"
                                ? "success"
                                : sec.verificationStatus === "NOT_PROVIDED"
                                ? "muted"
                                : "warning"
                            }
                            className="text-[10px]"
                          >
                            {sec.verificationStatus === "VERIFIED"
                              ? "Verified"
                              : sec.verificationStatus === "NOT_PROVIDED"
                              ? "Not provided"
                              : "Needs review"}
                          </Badge>
                        </div>
                      </div>
                      {editing ? (
                        <Textarea
                          className="text-sm bg-white min-h-[72px]"
                          value={sec.content}
                          onChange={(e) => {
                            const next = [...sections];
                            next[idx] = {
                              ...sec,
                              content: e.target.value,
                              source: "CLINICIAN",
                              sourceRef: "Clinician edited",
                              verificationStatus: "VERIFIED",
                            };
                            setSections(next);
                          }}
                        />
                      ) : (
                        <p className="text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                          {sec.content}
                        </p>
                      )}
                      {sec.sourceRef && (
                        <div className="text-[11px] text-slate-500">Ref: {sec.sourceRef}</div>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right rail: Missing info + Doctor Sign-off Note */}
          <div className="lg:col-span-4 space-y-4">
            {summaryState && (
              <Card>
                <CardHeader className="py-4">
                  <CardTitle className="text-sm">Clinician Review Notes</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Textarea
                    placeholder="Add review note, clarification request, or verification remark..."
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={busy}
                      onClick={() => runSummaryAction("APPROVED", editing)}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Approve Draft
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={busy}
                      onClick={() => runSummaryAction("REJECTED")}
                    >
                      <XCircle className="w-4 h-4" />
                      Reject Draft
                    </Button>
                  </div>
                  {summaryState.reviewedBy && (
                    <div className="text-xs text-slate-500 pt-2 border-t border-slate-100">
                      Last reviewed by <strong>{summaryState.reviewedBy.name}</strong> at{" "}
                      {formatDateTime(summaryState.reviewedAt)}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader className="py-4">
                <CardTitle className="text-sm">Missing Information ({missingList.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {missingList.length === 0 ? (
                  <p className="text-xs text-emerald-700 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    No missing core history sections flagged.
                  </p>
                ) : (
                  <ul className="space-y-1.5 text-xs text-amber-900">
                    {missingList.map((m) => (
                      <li key={m} className="p-2 rounded-lg bg-amber-50 border border-amber-200">
                        {m}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: Documents & OCR Verification */}
      {tab === "documents" && (
        <div className="grid lg:grid-cols-12 gap-5">
          {patient.documents.length === 0 ? (
            <Card className="lg:col-span-12 p-10 text-center text-slate-500 text-sm">
              No medical documents uploaded for this patient yet.
            </Card>
          ) : (
            <>
              <div className="lg:col-span-5 space-y-3">
                {patient.documents.map((doc) => (
                  <Card
                    key={doc.id}
                    className={cn(
                      "cursor-pointer transition-colors",
                      previewDocId === doc.id ? "border-2 border-teal-600" : "hover:border-slate-300"
                    )}
                    onClick={() => setPreviewDocId(doc.id)}
                  >
                    <CardHeader className="py-3.5 flex-row items-center justify-between space-y-0">
                      <div>
                        <div className="text-sm font-semibold text-navy-900">{doc.fileName}</div>
                        <div className="text-xs text-slate-500">
                          {doc.docType.replace("_", " ")} • {doc.docDate || "Unknown date"}
                        </div>
                      </div>
                      <Badge variant={doc.ocrStatus === "VERIFIED" ? "success" : "warning"}>
                        {doc.ocrStatus}
                      </Badge>
                    </CardHeader>
                  </Card>
                ))}

                {previewDoc && (
                  <Card className="overflow-hidden">
                    <CardHeader className="py-3 flex-row items-center justify-between space-y-0 bg-slate-50">
                      <span className="text-xs font-semibold text-navy-800">
                        Original Document Preview
                      </span>
                      <a
                        href={`/api/documents/${previewDoc.id}/file`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-teal-700 font-medium inline-flex items-center gap-1 hover:underline"
                      >
                        Open full file
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </CardHeader>
                    <div className="p-3 bg-slate-100">
                      {previewDoc.mimeType === "application/pdf" ? (
                        <iframe
                          src={`/api/documents/${previewDoc.id}/file`}
                          className="w-full h-96 rounded border bg-white"
                          title={previewDoc.fileName}
                        />
                      ) : (
                        <img
                          src={`/api/documents/${previewDoc.id}/file`}
                          alt={previewDoc.fileName}
                          className="w-full rounded border bg-white object-contain max-h-[520px]"
                        />
                      )}
                    </div>
                  </Card>
                )}
              </div>

              <div className="lg:col-span-7 space-y-4">
                {previewDoc && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">
                        OCR Verification — {previewDoc.fileName}
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Mode: {previewDoc.ocrMode}. Lab values are highlighted only when unit &amp;
                        reference range are present. Extraction is distinct from clinical
                        interpretation.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {previewDoc.entities.map((e) => (
                        <div
                          key={e.id}
                          className={cn(
                            "p-3.5 rounded-xl border space-y-2",
                            e.isAbnormal === true
                              ? "border-red-300 bg-red-50/40"
                              : "border-slate-200 bg-white"
                          )}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant="muted" className="text-[10px]">
                                {e.category}
                              </Badge>
                              <span className="text-sm font-semibold text-navy-900">{e.name}</span>
                              {e.isAbnormal === true && (
                                <Badge variant="danger" className="text-[10px]">
                                  Out of Range
                                </Badge>
                              )}
                              {e.confidence != null && (
                                <span className="text-[11px] text-slate-500">
                                  Conf: {Math.round(e.confidence * 100)}%
                                </span>
                              )}
                            </div>
                            <Badge
                              variant={
                                e.verificationStatus === "VERIFIED" ||
                                e.verificationStatus === "CORRECTED"
                                  ? "success"
                                  : e.verificationStatus === "REJECTED"
                                  ? "danger"
                                  : "warning"
                              }
                            >
                              {e.verificationStatus}
                            </Badge>
                          </div>

                          {editingEntityId === e.id ? (
                            <div className="flex items-center gap-2">
                              <Input
                                className="h-9 text-sm"
                                value={entityDraft}
                                onChange={(ev) => setEntityDraft(ev.target.value)}
                              />
                              <Button
                                size="sm"
                                variant="secondary"
                                disabled={busy}
                                onClick={() => verifyEntity(e.id, "CORRECTED", entityDraft)}
                              >
                                Save
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setEditingEntityId(null)}
                              >
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <div className="text-sm text-navy-900">
                              <strong className={e.isAbnormal === true ? "text-red-700" : ""}>
                                {e.value}
                                {e.dosage ? ` ${e.dosage}` : ""}
                                {e.frequency ? ` • ${e.frequency}` : ""}
                                {e.unit ? ` ${e.unit}` : ""}
                              </strong>
                              {e.referenceRange && (
                                <span className="text-xs text-slate-500 ml-2">
                                  (Ref: {e.referenceRange})
                                </span>
                              )}
                              {e.originalValue && (
                                <span className="text-[11px] text-slate-400 block">
                                  Original OCR: {e.originalValue}
                                </span>
                              )}
                            </div>
                          )}

                          <div className="flex flex-wrap gap-2 pt-1">
                            <Button
                              size="sm"
                              variant="subtle"
                              disabled={busy}
                              onClick={() => verifyEntity(e.id, "VERIFIED")}
                            >
                              Verify
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setEditingEntityId(e.id);
                                setEntityDraft(e.value);
                              }}
                            >
                              Correct Value
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-red-700"
                              disabled={busy}
                              onClick={() => verifyEntity(e.id, "REJECTED")}
                            >
                              Reject
                            </Button>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 3: Chronological Medical Timeline */}
      {tab === "timeline" && (
        <Card>
          <CardHeader>
            <CardTitle>Chronological Medical History Timeline</CardTitle>
            <CardDescription>
              Combined view of previous prescriptions, lab reports, discharge summaries, alerts,
              and current complaints. Unknown dates are labeled explicitly.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {conflictWarnings.length > 0 && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  Conflicting Information Detected — Review Required
                </div>
                {conflictWarnings.map((w) => (
                  <p key={w}>{w.replace("[CONFLICT] ", "")}</p>
                ))}
              </div>
            )}
            {patient.timelineEvents.length === 0 ? (
              <p className="text-sm text-slate-500">No timeline events recorded.</p>
            ) : (
              <div className="relative pl-6 border-l-2 border-teal-200 space-y-6">
                {patient.timelineEvents.map((ev) => (
                  <div key={ev.id} className="relative">
                    <span
                      className={cn(
                        "absolute -left-[31px] top-1 w-4 h-4 rounded-full border-2 border-white shadow",
                        ev.eventType === "EMERGENCY_ALERT"
                          ? "bg-red-600"
                          : ev.eventType === "LAB_REPORT"
                          ? "bg-amber-500"
                          : "bg-teal-600"
                      )}
                    />
                    <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Badge variant={ev.dateKnown ? "default" : "muted"}>
                            {ev.dateKnown && ev.eventDate ? ev.eventDate : "Unknown date"}
                          </Badge>
                          <span className="text-xs font-medium text-slate-500 uppercase">
                            {ev.eventType.replace("_", " ")}
                          </span>
                        </div>
                        {ev.sourceDocId && (
                          <button
                            type="button"
                            onClick={() => {
                              setPreviewDocId(ev.sourceDocId);
                              setTab("documents");
                            }}
                            className="text-xs font-semibold text-teal-700 hover:underline inline-flex items-center gap-1"
                          >
                            Open {ev.sourceLabel || "source document"}
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <h4 className="text-sm font-semibold text-navy-900">{ev.title}</h4>
                      <p className="text-xs text-slate-600">{ev.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 4: Interview Transcript + Structured History + AYUSH */}
      {tab === "interview" && (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Captured Clinical History Fields</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {patient.historyFields.length === 0 ? (
                  <p className="text-sm text-slate-500">No allopathic history fields recorded.</p>
                ) : (
                  patient.historyFields.map((f) => (
                    <div key={f.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-sm">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-semibold text-slate-600">{f.label}</span>
                        <Badge variant="muted" className="text-[10px]">
                          {f.source}
                        </Badge>
                      </div>
                      <div className="text-navy-900">{f.value}</div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {ayushSession?.ayushAssessment && (
              <Card className="border-teal-200 bg-teal-50/30">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Leaf className="w-4 h-4 text-teal-700" />
                    AYUSH Dashavidha Pariksha (Separate Record)
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Kept distinct from allopathic history. No autonomous Ayurvedic diagnosis.
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-3 text-xs">
                  {Object.entries(ayushSession.ayushAssessment)
                    .filter(
                      ([k, v]) =>
                        !["id", "patientId", "sessionId", "updatedAt", "status"].includes(k) && v
                    )
                    .map(([k, v]) => (
                      <div key={k} className="p-2.5 rounded-lg bg-white border border-teal-100">
                        <div className="uppercase text-[10px] text-slate-500 font-semibold">{k}</div>
                        <div className="text-navy-900 font-medium mt-0.5">{String(v)}</div>
                      </div>
                    ))}
                </CardContent>
              </Card>
            )}
          </div>

          <div className="lg:col-span-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Conversation Transcript</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 max-h-[600px] overflow-y-auto">
                {!allopathicSession || allopathicSession.messages.length === 0 ? (
                  <p className="text-sm text-slate-500">No chat transcript available.</p>
                ) : (
                  allopathicSession.messages.map((m) => (
                    <div
                      key={m.id}
                      className={cn(
                        "p-3 rounded-xl text-sm border",
                        m.role === "PATIENT"
                          ? "bg-navy-800 text-white border-navy-800 ml-8"
                          : m.role === "SYSTEM"
                          ? "bg-red-50 text-red-800 border-red-200 font-medium"
                          : "bg-slate-50 text-navy-900 border-slate-200 mr-8"
                      )}
                    >
                      <div className="text-[10px] uppercase opacity-70 mb-1">
                        {m.role} • {m.inputMode}
                      </div>
                      {m.content}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 5: FHIR / ABDM Demo */}
      {tab === "fhir" && (
        <Card>
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
            <div>
              <CardTitle className="flex flex-wrap items-center gap-2">
                FHIR R4 Bundle Preview
                <Badge variant="warning">DEMO INTEGRATION – NOT CONNECTED TO LIVE ABDM</Badge>
              </CardTitle>
              <CardDescription className="text-xs mt-1">
                Modular ABDM/HIS-compatible representation for future authorized API integration.
              </CardDescription>
            </div>
            {summaryState && (
              <Button
                variant="secondary"
                size="sm"
                disabled={busy}
                onClick={submitAbdmDemo}
              >
                <Send className="w-4 h-4" />
                {summaryState.abdmSyncStatus === "DEMO_SUBMITTED"
                  ? "Re-run Mock ABDM Submit"
                  : "Simulate ABDM / HIS Submission"}
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            {summaryState?.abdmSyncStatus === "DEMO_SUBMITTED" && (
              <div className="p-3 rounded-lg bg-teal-50 border border-teal-200 text-xs text-teal-900">
                Simulated submission recorded at {formatDateTime(summaryState.abdmSyncedAt)}. No
                external hospital or ABDM server was contacted.
              </div>
            )}
            <pre className="p-4 rounded-xl bg-navy-950 text-slate-100 text-xs overflow-x-auto max-h-[520px] leading-relaxed">
              {summaryState?.fhirBundleJson
                ? JSON.stringify(JSON.parse(summaryState.fhirBundleJson), null, 2)
                : "// No FHIR bundle generated yet."}
            </pre>
          </CardContent>
        </Card>
      )}

      {/* TAB 6: Audit Trail */}
      {tab === "audit" && (
        <div className="grid md:grid-cols-2 gap-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Doctor Review History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-sm">
              {patient.reviews.length === 0 ? (
                <p className="text-slate-500 text-xs">No doctor reviews logged yet.</p>
              ) : (
                patient.reviews.map((r) => (
                  <div key={r.id} className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                    <div className="flex items-center justify-between">
                      <Badge variant="teal">{r.action}</Badge>
                      <span className="text-xs text-slate-500">{formatDateTime(r.createdAt)}</span>
                    </div>
                    <div className="text-xs font-medium text-navy-900 mt-1">{r.doctor.name}</div>
                    {r.notes && <p className="text-xs text-slate-600 mt-1">{r.notes}</p>}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">System Audit Logs</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {initialAuditLogs.length === 0 ? (
                <p className="text-slate-500">No audit logs recorded.</p>
              ) : (
                initialAuditLogs.map((log) => (
                  <div key={log.id} className="p-2.5 rounded-lg border border-slate-200 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-navy-900">{log.action}</span>
                      <span className="text-slate-500 block">
                        {log.actorName} ({log.actorRole}) • {log.resourceType}
                      </span>
                    </div>
                    <span className="text-slate-400 whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
