"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileText,
  FileUp,
  FlaskConical,
  Pill,
  Sparkles,
  Upload,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { DemoBanner } from "@/components/demo-banner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";

interface EntityItem {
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
}

interface DocItem {
  id: string;
  docType: string;
  fileName: string;
  docDate: string | null;
  ocrMode: string;
  ocrStatus: string;
  rawText: string | null;
  entities: EntityItem[];
}

export function KioskDocuments({
  patient,
  sessionId,
  initialDocuments,
}: {
  patient: { id: string; mrn: string; fullName: string };
  sessionId: string | null;
  initialDocuments: DocItem[];
}) {
  const router = useRouter();
  const [docs, setDocs] = useState<DocItem[]>(initialDocuments);
  const [docType, setDocType] = useState<"PRESCRIPTION" | "LAB_REPORT" | "DISCHARGE_SUMMARY">(
    "PRESCRIPTION"
  );
  const [docDate, setDocDate] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("Please select a PNG, JPG, WEBP, or PDF file to upload.");
      return;
    }
    setUploading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const fd = new FormData();
      fd.append("patientId", patient.id);
      fd.append("docType", docType);
      if (docDate) fd.append("docDate", docDate);
      fd.append("file", file);
      const res = await fetch("/api/documents/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Upload failed");
        return;
      }
      setDocs((prev) => [data.document, ...prev]);
      setFile(null);
      setDocDate("");
      setSuccessMsg("Document uploaded and queued for review.");
    } catch {
      setError("Network error while uploading document.");
    } finally {
      setUploading(false);
    }
  }

  async function handleRunSample(
    sampleKey: "sample_prescription" | "sample_lab_report" | "sample_discharge"
  ) {
    setUploading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch("/api/documents/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId: patient.id, sampleKey }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not process sample document");
        return;
      }
      setDocs((prev) => [data.document, ...prev]);
      setSuccessMsg(`Extracted ${data.document.entities.length} structured item(s) in Demo OCR mode.`);
    } catch {
      setError("Network error.");
    } finally {
      setUploading(false);
    }
  }

  async function handleFinishCheckIn() {
    setUploading(true);
    if (sessionId) {
      await fetch(`/api/sessions/${sessionId}/complete`, { method: "POST" });
    }
    router.push(`/kiosk/${patient.id}/complete`);
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <DemoBanner compact />
      <header className="bg-white border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BrandLogo href="/" size="sm" />
          <div className="hidden sm:block border-l border-slate-200 pl-3">
            <div className="text-sm font-semibold text-navy-900">{patient.fullName}</div>
            <div className="text-xs text-slate-500">{patient.mrn} • Document Digitization</div>
          </div>
        </div>
        <Link
          href={`/kiosk/${patient.id}/interview`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-800"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Interview
        </Link>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-navy-900">Upload Previous Medical Documents</h1>
            <p className="text-slate-600 text-sm mt-1">
              Add prescriptions, laboratory reports, or discharge summaries. Extracted fields stay
              marked <strong>Needs Review</strong> until confirmed by a clinician.
            </p>
          </div>
          <Button variant="secondary" size="lg" onClick={handleFinishCheckIn} disabled={uploading}>
            Complete Check-In &amp; Generate Summary
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>

        {error && (
          <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}
        {successMsg && (
          <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {successMsg}
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Upload Form + One-Click Demo Samples */}
          <div className="lg:col-span-5 space-y-5">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileUp className="w-4 h-4 text-teal-600" />
                  Upload Your Document
                </CardTitle>
                <CardDescription>PNG, JPG, WEBP, or PDF up to 8 MB.</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpload} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-navy-800">Document Type</label>
                    <Select
                      value={docType}
                      onChange={(e) => setDocType(e.target.value as typeof docType)}
                    >
                      <option value="PRESCRIPTION">Prescription</option>
                      <option value="LAB_REPORT">Laboratory Report</option>
                      <option value="DISCHARGE_SUMMARY">Discharge Summary</option>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-navy-800">
                      Document Date (optional)
                    </label>
                    <Input
                      type="date"
                      value={docDate}
                      onChange={(e) => setDocDate(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-navy-800">Select File</label>
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,.pdf"
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                      className="block w-full text-sm text-slate-600 file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-teal-50 file:text-teal-800 hover:file:bg-teal-100 border border-dashed border-slate-300 rounded-xl p-3 bg-slate-50"
                    />
                  </div>
                  <Button type="submit" size="lg" className="w-full" disabled={uploading}>
                    <Upload className="w-4 h-4" />
                    {uploading ? "Processing..." : "Upload & Extract Fields"}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Sparkles className="w-4 h-4 text-teal-600" />
                  Try Built-In Sample Documents (Demo OCR)
                </CardTitle>
                <CardDescription>
                  No physical reports handy? Click a synthetic document to test extraction &amp;
                  reference-range flagging.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-start"
                  disabled={uploading}
                  onClick={() => handleRunSample("sample_prescription")}
                >
                  <Pill className="w-4 h-4 text-teal-600" />
                  Test Sample Prescription
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-start"
                  disabled={uploading}
                  onClick={() => handleRunSample("sample_lab_report")}
                >
                  <FlaskConical className="w-4 h-4 text-teal-600" />
                  Test Sample Pathology Lab Report
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-start"
                  disabled={uploading}
                  onClick={() => handleRunSample("sample_discharge")}
                >
                  <FileText className="w-4 h-4 text-teal-600" />
                  Test Sample Discharge Summary
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Extracted Documents List */}
          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-base font-semibold text-navy-900">
              Processed Documents ({docs.length})
            </h2>
            {docs.length === 0 ? (
              <Card className="p-10 text-center text-slate-500 text-sm">
                No documents uploaded yet. Upload a report or click a sample document on the left.
              </Card>
            ) : (
              docs.map((doc) => (
                <Card key={doc.id}>
                  <CardHeader className="flex-row items-center justify-between space-y-0">
                    <div>
                      <CardTitle className="text-sm flex items-center gap-2">
                        <FileText className="w-4 h-4 text-teal-600" />
                        {doc.fileName}
                      </CardTitle>
                      <CardDescription className="text-xs mt-0.5">
                        {doc.docType.replace("_", " ")} • Date: {doc.docDate || "Unknown date"}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="muted">{doc.ocrMode}</Badge>
                      <Badge variant={doc.ocrStatus === "VERIFIED" ? "success" : "warning"}>
                        {doc.ocrStatus === "VERIFIED" ? "Verified" : "Needs Review"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2 pr-3 font-semibold">Category</th>
                            <th className="py-2 pr-3 font-semibold">Item</th>
                            <th className="py-2 pr-3 font-semibold">Extracted Value</th>
                            <th className="py-2 pr-3 font-semibold">Ref Range</th>
                            <th className="py-2 font-semibold">Confidence</th>
                          </tr>
                        </thead>
                        <tbody>
                          {doc.entities.map((e) => (
                            <tr key={e.id} className="border-b border-slate-100 last:border-0">
                              <td className="py-2 pr-3 text-slate-500">{e.category}</td>
                              <td className="py-2 pr-3 font-medium text-navy-900">{e.name}</td>
                              <td className="py-2 pr-3">
                                <span
                                  className={
                                    e.isAbnormal === true
                                      ? "font-bold text-red-700"
                                      : "text-navy-900"
                                  }
                                >
                                  {e.value}
                                  {e.dosage ? ` ${e.dosage}` : ""}
                                  {e.frequency ? ` (${e.frequency})` : ""}
                                  {e.unit ? ` ${e.unit}` : ""}
                                </span>
                                {e.isAbnormal === true && (
                                  <Badge variant="danger" className="ml-2 text-[10px]">
                                    Out of range
                                  </Badge>
                                )}
                              </td>
                              <td className="py-2 pr-3 text-slate-500">
                                {e.referenceRange || "—"}
                              </td>
                              <td className="py-2">
                                {e.confidence != null
                                  ? `${Math.round(e.confidence * 100)}%`
                                  : "Manual"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
