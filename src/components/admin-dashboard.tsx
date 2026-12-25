"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  MonitorSmartphone,
  RotateCcw,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateTime, formatDuration } from "@/lib/utils";

interface AdminProps {
  kpis: {
    totalRegistrations: number;
    activeSessions: number;
    waitingPatients: number;
    completedConsultations: number;
    avgIntakeSeconds: number;
    activeAlerts: number;
    totalAlerts: number;
  };
  kiosks: {
    id: string;
    code: string;
    name: string;
    location: string;
    status: string;
    sessionsToday: number;
    dbPatientsCount: number;
    avgDurationSec: number;
  }[];
  pathwayData: { name: string; count: number }[];
  languageData: { name: string; count: number }[];
  recentLogs: {
    id: string;
    actorName: string;
    actorRole: string;
    action: string;
    resourceType: string;
    createdAt: string | Date;
  }[];
}

const PIE_COLORS = ["#0f2942", "#0d9488", "#64748b"];

export function AdminDashboard({ data }: { data: AdminProps }) {
  const router = useRouter();
  const [resetting, setResetting] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function handleResetDemo() {
    if (!confirm("Reset all database records back to the default hackathon demo dataset?")) return;
    setResetting(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/reset-demo", { method: "POST" });
      if (res.ok) {
        setMsg("Demo database reset to default synthetic seed data.");
        router.refresh();
      } else {
        setMsg("Failed to reset demo data.");
      }
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900">
            Hospital Administration Dashboard
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Synthetic demonstration metrics for OPD throughput, kiosk status, and audit logs.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={resetting}
          onClick={handleResetDemo}
        >
          <RotateCcw className="w-4 h-4" />
          {resetting ? "Resetting..." : "Reset Demo Data"}
        </Button>
      </div>

      {msg && (
        <div className="p-3 rounded-lg bg-teal-50 border border-teal-200 text-sm text-teal-900">
          {msg}
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {[
          { label: "Total Patients", value: data.kpis.totalRegistrations, icon: Users, tone: "text-navy-800" },
          { label: "Active Sessions", value: data.kpis.activeSessions, icon: Activity, tone: "text-teal-700" },
          { label: "Waiting Patients", value: data.kpis.waitingPatients, icon: Clock, tone: "text-amber-700" },
          { label: "Completed Visits", value: data.kpis.completedConsultations, icon: CheckCircle2, tone: "text-emerald-700" },
          { label: "Avg Intake Time", value: formatDuration(data.kpis.avgIntakeSeconds), icon: Clock, tone: "text-navy-700" },
          { label: "Active / Total Alerts", value: `${data.kpis.activeAlerts} / ${data.kpis.totalAlerts}`, icon: AlertTriangle, tone: "text-red-700" },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label}>
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium text-slate-500">{kpi.label}</div>
                  <div className={`text-2xl font-bold mt-1 ${kpi.tone}`}>{kpi.value}</div>
                </div>
                <Icon className={`w-5 h-5 ${kpi.tone} opacity-75`} />
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-base">Intake Sessions by Clinical Pathway</CardTitle>
            <CardDescription className="text-xs">
              Based on current synthetic demo sessions in SQLite.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.pathwayData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#334155" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#334155" }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0d9488" radius={[6, 6, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base">Preferred Language Distribution</CardTitle>
            <CardDescription className="text-xs">
              Registered patients across English, Hindi, and Gujarati.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-64 flex flex-col items-center justify-center gap-2">
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie
                  data={data.languageData}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={38}
                  outerRadius={68}
                  isAnimationActive={false}
                >
                  {data.languageData.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-700">
              {data.languageData.map((entry, idx) => (
                <span key={entry.name} className="inline-flex items-center gap-1.5 font-medium">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                  />
                  {entry.name}: {entry.count}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Kiosk Status & Recent Activity */}
      <div className="grid lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <MonitorSmartphone className="w-4 h-4 text-teal-600" />
              Kiosk Fleet Status (Demo Telemetry)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Code</th>
                    <th className="py-2.5 px-4 font-semibold">Location</th>
                    <th className="py-2.5 px-4 font-semibold">Status</th>
                    <th className="py-2.5 px-4 font-semibold">DB Patients</th>
                    <th className="py-2.5 px-4 font-semibold">Demo Telemetry</th>
                  </tr>
                </thead>
                <tbody>
                  {data.kiosks.map((k) => (
                    <tr key={k.id} className="border-b border-slate-100 last:border-0">
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-navy-900">
                        {k.code}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-navy-900">{k.name}</div>
                        <div className="text-xs text-slate-500">{k.location}</div>
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant={k.status === "ONLINE" ? "success" : k.status === "BUSY" ? "warning" : "danger"}>
                          {k.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 font-semibold text-teal-700">{k.dbPatientsCount}</td>
                      <td className="py-3 px-4 text-xs text-slate-500">
                        {k.sessionsToday} sim. • {formatDuration(k.avgDurationSec)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base">Recent Audit Activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 max-h-80 overflow-y-auto text-xs">
            {data.recentLogs.map((log) => (
              <div key={log.id} className="p-2.5 rounded-lg border border-slate-200 bg-slate-50">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-navy-900">{log.action}</span>
                  <span className="text-slate-400 whitespace-nowrap">
                    {formatDateTime(log.createdAt)}
                  </span>
                </div>
                <div className="text-slate-600 mt-0.5">
                  {log.actorName} ({log.actorRole}) • {log.resourceType}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
