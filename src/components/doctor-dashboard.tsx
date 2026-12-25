"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  Search,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { formatDateTime } from "@/lib/utils";

interface QueuePatient {
  id: string;
  mrn: string;
  fullName: string;
  age: number;
  gender: string;
  language: string;
  status: string;
  priority: string;
  chiefSummary: string | null;
  registeredAt: string | Date;
  sessions: { completenessScore: number; status: string; pathway: string; mode: string }[];
  summaries: { id: string; status: string }[];
  emergencyAlerts: { id: string; severity: string; title: string }[];
  _count: { documents: number };
}

function priorityBadge(priority: string) {
  if (priority === "EMERGENCY") return <Badge variant="danger">EMERGENCY</Badge>;
  if (priority === "URGENT") return <Badge variant="warning">URGENT</Badge>;
  return <Badge variant="muted">ROUTINE</Badge>;
}

function statusBadge(status: string) {
  switch (status) {
    case "EMERGENCY":
      return <Badge variant="danger">Immediate Triage</Badge>;
    case "WAITING_DOCTOR":
      return <Badge variant="teal">Waiting Doctor</Badge>;
    case "IN_CONSULTATION":
      return <Badge variant="default">In Consultation</Badge>;
    case "RETURNED_CLARIFICATION":
      return <Badge variant="warning">Needs Clarification</Badge>;
    case "COMPLETED":
      return <Badge variant="success">Completed</Badge>;
    case "IN_INTERVIEW":
      return <Badge variant="default">In Interview</Badge>;
    default:
      return <Badge variant="muted">{status.replace("_", " ")}</Badge>;
  }
}

export function DoctorDashboard({
  initialPatients,
  metrics,
}: {
  initialPatients: QueuePatient[];
  metrics: {
    totalPatients: number;
    waitingPatients: number;
    completedInterviews: number;
    pendingReviews: number;
    emergencyAlerts: number;
  };
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");

  const filtered = initialPatients.filter((p) => {
    const q = search.trim().toLowerCase();
    const matchesQ =
      !q ||
      p.fullName.toLowerCase().includes(q) ||
      p.mrn.toLowerCase().includes(q) ||
      (p.chiefSummary || "").toLowerCase().includes(q);
    const matchesStatus = statusFilter === "ALL" || p.status === statusFilter;
    const matchesPriority = priorityFilter === "ALL" || p.priority === priorityFilter;
    return matchesQ && matchesStatus && matchesPriority;
  });

  const activeEmergencyPatients = initialPatients.filter((p) => p.emergencyAlerts.length > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900">
            Outpatient Doctor Dashboard
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Review structured intake drafts, verify uploaded records, and manage priority triage.
          </p>
        </div>
        <Link
          href="/doctor/alerts"
          className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700"
        >
          <AlertTriangle className="w-4 h-4" />
          Emergency Alerts ({metrics.emergencyAlerts})
        </Link>
      </div>

      {/* Active Emergency Banner */}
      {activeEmergencyPatients.length > 0 && (
        <div className="rounded-xl bg-red-50 border-2 border-red-300 p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-red-900 text-sm">
                {activeEmergencyPatients.length} Active Red-Flag Escalation
                {activeEmergencyPatients.length > 1 ? "s" : ""} Requiring Immediate Human Review
              </div>
              <div className="text-xs text-red-700 mt-0.5">
                {activeEmergencyPatients.map((p) => `${p.fullName} (${p.mrn})`).join(" • ")}
              </div>
            </div>
          </div>
          <Link
            href={`/doctor/patients/${activeEmergencyPatients[0].id}`}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
          >
            Open Urgent Chart
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: "Total Patients", value: metrics.totalPatients, icon: Users, tone: "text-navy-800" },
          { label: "Waiting", value: metrics.waitingPatients, icon: Clock, tone: "text-teal-700" },
          { label: "Completed Interviews", value: metrics.completedInterviews, icon: CheckCircle2, tone: "text-emerald-700" },
          { label: "Pending Reviews", value: metrics.pendingReviews, icon: ClipboardList, tone: "text-amber-700" },
          { label: "Emergency Alerts", value: metrics.emergencyAlerts, icon: AlertTriangle, tone: "text-red-700" },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.label}>
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium text-slate-500">{card.label}</div>
                  <div className={`text-2xl font-bold mt-1 ${card.tone}`}>{card.value}</div>
                </div>
                <Icon className={`w-5 h-5 ${card.tone} opacity-75`} />
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Patient Queue Table */}
      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle>OPD Patient Queue ({filtered.length})</CardTitle>
            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  placeholder="Search name, MRN, complaint..."
                  className="pl-9 h-9 text-sm"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <Select
                className="h-9 text-xs w-40"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">All Statuses</option>
                <option value="EMERGENCY">Emergency</option>
                <option value="WAITING_DOCTOR">Waiting Doctor</option>
                <option value="IN_CONSULTATION">In Consultation</option>
                <option value="RETURNED_CLARIFICATION">Needs Clarification</option>
                <option value="COMPLETED">Completed</option>
              </Select>
              <Select
                className="h-9 text-xs w-36"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
              >
                <option value="ALL">All Priorities</option>
                <option value="EMERGENCY">Emergency</option>
                <option value="URGENT">Urgent</option>
                <option value="ROUTINE">Routine</option>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-semibold">Patient</th>
                  <th className="py-3 px-4 font-semibold">Age / Sex</th>
                  <th className="py-3 px-4 font-semibold">Chief Complaint</th>
                  <th className="py-3 px-4 font-semibold">Priority</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold">Intake</th>
                  <th className="py-3 px-4 font-semibold">Docs</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-500">
                      No patients match the selected filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((p) => {
                    const latestSession = p.sessions[0];
                    return (
                      <tr
                        key={p.id}
                        className="border-b border-slate-100 hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-3.5 px-4 min-w-[180px] whitespace-nowrap">
                          <div className="font-semibold text-navy-900">{p.fullName}</div>
                          <div className="text-xs text-slate-500 font-mono">
                            {p.mrn} • {p.language.toUpperCase()}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap text-slate-700">
                          {p.age} / {p.gender.charAt(0)}
                        </td>
                        <td className="py-3.5 px-4 max-w-xs">
                          <div className="truncate text-navy-900">
                            {p.chiefSummary || "Pending intake"}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Checked in: {formatDateTime(p.registeredAt)}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">{priorityBadge(p.priority)}</td>
                        <td className="py-3.5 px-4 whitespace-nowrap">{statusBadge(p.status)}</td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {latestSession ? (
                            <div className="flex items-center gap-2">
                              <div className="w-16 h-2 rounded-full bg-slate-200 overflow-hidden">
                                <div
                                  className="h-full bg-teal-600"
                                  style={{ width: `${latestSession.completenessScore}%` }}
                                />
                              </div>
                              <span className="text-xs font-medium text-slate-700">
                                {latestSession.completenessScore}%
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">Not started</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                            <FileText className="w-3.5 h-3.5" />
                            {p._count.documents}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <Link
                            href={`/doctor/patients/${p.id}`}
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-navy-800 text-white text-xs font-semibold hover:bg-navy-700"
                          >
                            Review
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
