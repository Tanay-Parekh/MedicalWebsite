import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date | null | undefined, fallback = "Unknown date") {
  if (!date) return fallback;
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return String(date);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(date: string | Date | null | undefined) {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return String(date);
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDuration(seconds: number | null | undefined) {
  if (!seconds || seconds <= 0) return "—";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${s}s`;
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function evaluateLabAbnormality(
  valueStr: string | null | undefined,
  unit: string | null | undefined,
  referenceRange: string | null | undefined
): boolean | null {
  if (!valueStr || !unit || !referenceRange) return null;
  const numMatch = valueStr.replace(/,/g, "").match(/-?\d+(?:\.\d+)?/);
  if (!numMatch) return null;
  const value = parseFloat(numMatch[0]);
  if (Number.isNaN(value)) return null;

  const ref = referenceRange.replace(/,/g, "").trim();

  // Pattern: "low - high" or "low–high"
  const rangeMatch = ref.match(/^(-?\d+(?:\.\d+)?)\s*[-–to]+\s*(-?\d+(?:\.\d+)?)$/);
  if (rangeMatch) {
    const low = parseFloat(rangeMatch[1]);
    const high = parseFloat(rangeMatch[2]);
    if (!Number.isNaN(low) && !Number.isNaN(high)) {
      return value < low || value > high;
    }
  }

  // Pattern: "< 100" or "<= 100"
  const ltMatch = ref.match(/^<=?\s*(-?\d+(?:\.\d+)?)$/);
  if (ltMatch) {
    const high = parseFloat(ltMatch[1]);
    if (!Number.isNaN(high)) return ref.startsWith("<=") ? value > high : value >= high;
  }

  // Pattern: "> 40" or ">= 40"
  const gtMatch = ref.match(/^>=?\s*(-?\d+(?:\.\d+)?)$/);
  if (gtMatch) {
    const low = parseFloat(gtMatch[1]);
    if (!Number.isNaN(low)) return ref.startsWith(">=") ? value < low : value <= low;
  }

  return null;
}

export function generateMrn(sequenceNum?: number): string {
  const year = new Date().getFullYear();
  const num = sequenceNum ?? Math.floor(1000 + Math.random() * 9000);
  return `MK-${year}-${String(num).padStart(4, "0")}`;
}

export function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
}
