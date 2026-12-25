import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CareBridge — Connecting Patients and Better Care.",
  description:
    "Connecting Patients and Better Care. Structured clinical history-taking, medical document digitization, and triage alerts for outpatient departments. Hackathon demonstration prototype.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 font-sans text-navy-800">
        {children}
      </body>
    </html>
  );
}
