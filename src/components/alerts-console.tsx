"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, CheckCircle2, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatDateTime, safeJsonParse } from "@/lib/utils";

interface AlertRecord {
  id: string;
  ruleCode: string;
  severity: string;
  title: string;
  triggerSymptomsJson: string;
  guidanceMessage: string;
  status: string;
  staffNote: string | null;
  createdAt: string | Date;
  acknowledgedAt: string | Date | null;
  patient: { id: string; fullName: string; mrn: string; age: number; gender: string; kioskId: string | null };
  acknowledgedBy: { name: string; role: string } | null;
}

export function AlertsConsole({ initialAlerts }: { initialAlerts: AlertRecord[] }) {
  const [alerts, setAlerts] = useState<AlertRecord[]>(initialAlerts);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  async function updateAlert(id: string, status: "ACKNOWLEDGED" | "RESOLVED") {
    setUpdatingId(id);
    try {
      const res = await fetch(`/api/alerts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, staffNote: notes[id] || undefined }),
      });
      const data = await res.json();
      if (res.ok && data.alert) {
        setAlerts((prev) =>
          prev.map((a) => (a.id === id ? { ...a, ...data.alert } : a))
        );
      }
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900 flex items-center gap-2.5">
          <ShieldAlert className="w-6 h-6 text-red-600" />
          Emergency Red-Flag Triage Alerts
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          High-risk symptom combinations flagged by clinician-reviewed rules. Requires immediate
          human evaluation — not autonomous diagnosis.
        </p>
      </div>

      {alerts.length === 0 ? (
        <Card className="p-10 text-center text-slate-500">
          No emergency alerts recorded.
        </Card>
      ) : (
        <div className="space-y-4">
          {alerts.map((a) => {
            const triggers = safeJsonParse<string[]>(a.triggerSymptomsJson, []);
            return (
              <Card
                key={a.id}
                className={
                  a.status === "ACTIVE"
                    ? "border-2 border-red-300 bg-red-50/30"
                    : "border-slate-200"
                }
              >
                <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={a.status === "ACTIVE" ? "danger" : a.status === "ACKNOWLEDGED" ? "warning" : "success"}>
                        {a.status}
                      </Badge>
                      <Badge variant="muted">{a.ruleCode}</Badge>
                      <Badge variant="danger">{a.severity}</Badge>
                    </div>
                    <CardTitle className="text-base flex items-center gap-2 pt-1">
                      <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                      {a.title}
                    </CardTitle>
                    <p className="text-xs text-slate-600">
                      Patient: <strong>{a.patient.fullName}</strong> ({a.patient.mrn}, {a.patient.age}y/
                      {a.patient.gender.charAt(0)}) • Kiosk: {a.patient.kioskId || "N/A"} •{" "}
                      {formatDateTime(a.createdAt)}
                    </p>
                  </div>
                  <Link
                    href={`/doctor/patients/${a.patient.id}`}
                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-navy-800 text-white text-xs font-semibold hover:bg-navy-700"
                  >
                    Open Patient Record
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-navy-900">{a.guidanceMessage}</p>
                  {triggers.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="font-semibold text-slate-500">Matched phrases:</span>
                      {triggers.map((t) => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded bg-red-100 text-red-800 font-medium"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}

                  {a.acknowledgedBy && (
                    <div className="text-xs text-slate-600 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Last updated by <strong>{a.acknowledgedBy.name}</strong> ({a.acknowledgedBy.role}){" "}
                      {a.acknowledgedAt ? `at ${formatDateTime(a.acknowledgedAt)}` : ""}
                      {a.staffNote ? ` — "${a.staffNote}"` : ""}
                    </div>
                  )}

                  {a.status !== "RESOLVED" && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/80">
                      <Input
                        className="flex-1 min-w-[220px] h-9 text-sm"
                        placeholder="Optional triage note (e.g., vitals checked, ECG ordered)..."
                        value={notes[a.id] || ""}
                        onChange={(e) => setNotes({ ...notes, [a.id]: e.target.value })}
                      />
                      {a.status === "ACTIVE" && (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={updatingId === a.id}
                          onClick={() => updateAlert(a.id, "ACKNOWLEDGED")}
                        >
                          Acknowledge Alert
                        </Button>
                      )}
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={updatingId === a.id}
                        onClick={() => updateAlert(a.id, "RESOLVED")}
                      >
                        Mark Resolved / Handed to Doctor
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
