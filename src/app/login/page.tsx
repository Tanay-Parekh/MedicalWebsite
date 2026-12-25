"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Lock, ShieldCheck, Stethoscope, UserCog, BellRing } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { DemoBanner } from "@/components/demo-banner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function doLogin(loginEmail: string, loginPass: string) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPass }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed");
        setLoading(false);
        return;
      }
      const role = data.user?.role;
      if (role === "ADMIN") {
        router.push("/admin");
      } else if (role === "TRIAGE") {
        router.push("/doctor/alerts");
      } else {
        router.push("/doctor");
      }
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    doLogin(email, password);
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <DemoBanner compact />
      <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center justify-between">
            <BrandLogo href="/" size="md" />
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-navy-800"
            >
              <ArrowLeft className="w-4 h-4" />
              Home
            </Link>
          </div>

          <Card className="shadow-elevated">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Lock className="w-4 h-4 text-teal-600" />
                Staff Portal Sign In
              </CardTitle>
              <CardDescription>
                CareBridge — Connecting Patients and Better Care. Role-based access for Doctors,
                Triage Nurses, and Hospital Administrators.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-navy-800" htmlFor="email">
                    Email address
                  </label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="doctor@medikiosk.demo"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-navy-800" htmlFor="password">
                    Password
                  </label>
                  <Input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" size="lg" className="w-full" disabled={loading}>
                  {loading ? "Signing in..." : "Sign in"}
                </Button>
              </form>

              <div className="pt-4 border-t border-slate-200 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                  One-Click Hackathon Demo Accounts
                </div>
                <button
                  type="button"
                  onClick={() => doLogin("doctor@medikiosk.demo", "Doctor@123")}
                  disabled={loading}
                  className="w-full text-left p-3 rounded-lg border border-slate-200 hover:border-teal-400 hover:bg-teal-50/40 transition-colors flex items-center justify-between"
                >
                  <span className="flex items-center gap-2.5">
                    <Stethoscope className="w-4 h-4 text-teal-700" />
                    <span>
                      <span className="block text-sm font-semibold text-navy-900">
                        Doctor — Dr. Priya Deshmukh
                      </span>
                      <span className="block text-xs text-slate-500">
                        doctor@medikiosk.demo / Doctor@123
                      </span>
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => doLogin("admin@medikiosk.demo", "Admin@123")}
                  disabled={loading}
                  className="w-full text-left p-3 rounded-lg border border-slate-200 hover:border-teal-400 hover:bg-teal-50/40 transition-colors flex items-center justify-between"
                >
                  <span className="flex items-center gap-2.5">
                    <UserCog className="w-4 h-4 text-navy-700" />
                    <span>
                      <span className="block text-sm font-semibold text-navy-900">
                        Admin — Rajesh Kulkarni
                      </span>
                      <span className="block text-xs text-slate-500">
                        admin@medikiosk.demo / Admin@123
                      </span>
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => doLogin("triage@medikiosk.demo", "Triage@123")}
                  disabled={loading}
                  className="w-full text-left p-3 rounded-lg border border-slate-200 hover:border-teal-400 hover:bg-teal-50/40 transition-colors flex items-center justify-between"
                >
                  <span className="flex items-center gap-2.5">
                    <BellRing className="w-4 h-4 text-amber-600" />
                    <span>
                      <span className="block text-sm font-semibold text-navy-900">
                        Triage — Nurse Ananya Nair
                      </span>
                      <span className="block text-xs text-slate-500">
                        triage@medikiosk.demo / Triage@123
                      </span>
                    </span>
                  </span>
                </button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
