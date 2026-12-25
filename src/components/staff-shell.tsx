"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  LayoutDashboard,
  LogOut,
  MonitorSmartphone,
  ShieldCheck,
  Stethoscope,
  Users,
  Menu,
  X,
} from "lucide-react";
import { useState } from "react";
import { BrandLogo } from "./brand-logo";
import { DemoBanner } from "./demo-banner";
import { cn } from "@/lib/utils";
import type { StaffSession } from "@/lib/auth";

export function StaffShell({
  session,
  alertCount = 0,
  children,
}: {
  session: StaffSession;
  alertCount?: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    {
      label: "Doctor Queue",
      href: "/doctor",
      icon: Stethoscope,
      roles: ["DOCTOR", "ADMIN", "TRIAGE"],
      active: pathname === "/doctor" || pathname.startsWith("/doctor/patients"),
    },
    {
      label: "Emergency Alerts",
      href: "/doctor/alerts",
      icon: AlertTriangle,
      roles: ["DOCTOR", "ADMIN", "TRIAGE"],
      badge: alertCount,
      active: pathname.startsWith("/doctor/alerts"),
    },
    {
      label: "Admin Analytics",
      href: "/admin",
      icon: BarChart3,
      roles: ["ADMIN"],
      active: pathname === "/admin",
    },
    {
      label: "Patient Kiosk",
      href: "/kiosk",
      icon: MonitorSmartphone,
      roles: ["DOCTOR", "ADMIN", "TRIAGE"],
      active: pathname.startsWith("/kiosk"),
    },
  ].filter((item) => item.roles.includes(session.role));

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <DemoBanner compact />
      <div className="flex flex-1 min-h-0">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-navy-800 text-slate-100 border-r border-navy-900">
          <div className="h-16 px-5 flex items-center border-b border-navy-700/80">
            <BrandLogo href="/" light size="md" />
          </div>
          <nav className="flex-1 p-3 space-y-1">
            <div className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Clinical Workspace
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                    item.active
                      ? "bg-teal-600 text-white shadow-sm"
                      : "text-slate-200 hover:bg-navy-700/80"
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold bg-red-500 text-white">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="p-4 border-t border-navy-700/80 space-y-3">
            <div className="rounded-lg bg-navy-900/70 p-3 border border-navy-700">
              <div className="flex items-center gap-2 text-xs text-teal-300 font-medium mb-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                Signed in as {session.role}
              </div>
              <div className="text-sm font-semibold text-white truncate">{session.name}</div>
              <div className="text-xs text-slate-400 truncate">
                {session.department || session.email}
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-200 hover:bg-navy-700 border border-navy-600 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-slate-900/50"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="relative w-72 max-w-[85vw] flex flex-col bg-navy-800 text-slate-100 h-full shadow-xl">
              <div className="h-16 px-5 flex items-center justify-between border-b border-navy-700">
                <BrandLogo href="/" light size="sm" />
                <button onClick={() => setMobileOpen(false)} className="p-1.5 text-slate-300">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 p-3 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center justify-between gap-2 px-3 py-3 rounded-lg text-sm font-medium",
                        item.active ? "bg-teal-600 text-white" : "text-slate-200 hover:bg-navy-700"
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4" />
                        {item.label}
                      </span>
                      {item.badge !== undefined && item.badge > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-red-500 text-white">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>
              <div className="p-4 border-t border-navy-700">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm text-white bg-navy-700"
                >
                  <LogOut className="w-4 h-4" />
                  Sign out
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="lg:hidden h-14 px-4 bg-white border-b border-slate-200 flex items-center justify-between sticky top-0 z-30">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                className="p-2 -ml-2 rounded-lg text-navy-800 hover:bg-slate-100"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <BrandLogo href="/" size="sm" />
            </div>
            <span className="text-xs font-medium px-2 py-1 rounded-full bg-navy-50 text-navy-800 border border-navy-200">
              {session.role}
            </span>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}

// Re-export unused icon check safely
export { LayoutDashboard, Users };
