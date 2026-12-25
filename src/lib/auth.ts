import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export type UserRole = "DOCTOR" | "ADMIN" | "TRIAGE";

export interface StaffSession {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  department?: string | null;
}

export interface PatientSession {
  patientId: string;
  mrn: string;
  fullName: string;
  language: "en" | "hi" | "gu";
}

const STAFF_COOKIE = "medikiosk_session";
const PATIENT_COOKIE = "medikiosk_patient_session";
const MIN_SECRET_LENGTH = 32;

const globalForAuth = globalThis as unknown as {
  __carebridgeDevSecret?: string;
};

function isWeakSecret(secret: string): boolean {
  const lower = secret.toLowerCase();
  return (
    secret.length < MIN_SECRET_LENGTH ||
    lower.includes("change-in-production") ||
    lower.includes("local-dev-secret") ||
    lower.includes("your-secret") ||
    /^(.)\1+$/.test(secret)
  );
}

export function resolveSessionSecret(
  env: { SESSION_SECRET?: string; NODE_ENV?: string } = process.env
): string {
  const configured = env.SESSION_SECRET?.trim() || "";
  const isProd = env.NODE_ENV === "production";

  if (configured) {
    if (isProd && isWeakSecret(configured)) {
      throw new Error(
        `Invalid SESSION_SECRET for production: must be a strong random value of at least ${MIN_SECRET_LENGTH} characters (not a placeholder).`
      );
    }
    return configured;
  }

  if (isProd) {
    throw new Error(
      `Missing SESSION_SECRET environment variable. Production requires a strong random secret of at least ${MIN_SECRET_LENGTH} characters.`
    );
  }

  // Non-production only: generate an ephemeral per-process CSPRNG secret (never hardcoded)
  if (!globalForAuth.__carebridgeDevSecret) {
    const bytes = new Uint8Array(32);
    globalThis.crypto.getRandomValues(bytes);
    globalForAuth.__carebridgeDevSecret = Array.from(bytes, (b) =>
      b.toString(16).padStart(2, "0")
    ).join("");
  }
  return globalForAuth.__carebridgeDevSecret;
}

function getSecretKey(): Uint8Array {
  return new TextEncoder().encode(resolveSessionSecret());
}

export async function createStaffToken(payload: StaffSession): Promise<string> {
  return new SignJWT({ ...payload, scope: "staff" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(getSecretKey());
}

export async function createPatientToken(payload: PatientSession): Promise<string> {
  return new SignJWT({ ...payload, scope: "patient" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("4h")
    .sign(getSecretKey());
}

export async function getStaffSession(): Promise<StaffSession | null> {
  try {
    const store = await cookies();
    const token = store.get(STAFF_COOKIE)?.value;
    if (!token) return null;
    const { payload } = await jwtVerify(token, getSecretKey());
    if (payload.scope !== "staff") return null;
    return {
      userId: String(payload.userId),
      email: String(payload.email),
      name: String(payload.name),
      role: payload.role as UserRole,
      department: payload.department ? String(payload.department) : null,
    };
  } catch {
    return null;
  }
}

export async function getPatientSession(): Promise<PatientSession | null> {
  try {
    const store = await cookies();
    const token = store.get(PATIENT_COOKIE)?.value;
    if (!token) return null;
    const { payload } = await jwtVerify(token, getSecretKey());
    if (payload.scope !== "patient") return null;
    return {
      patientId: String(payload.patientId),
      mrn: String(payload.mrn),
      fullName: String(payload.fullName),
      language: (payload.language as "en" | "hi" | "gu") || "en",
    };
  } catch {
    return null;
  }
}

export function setStaffCookie(res: NextResponse, token: string) {
  res.cookies.set(STAFF_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
    secure: process.env.NODE_ENV === "production" && process.env.FORCE_SECURE_COOKIES === "true",
  });
}

export function clearStaffCookie(res: NextResponse) {
  res.cookies.set(STAFF_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export function setPatientCookie(res: NextResponse, token: string) {
  res.cookies.set(PATIENT_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 4,
    secure: process.env.NODE_ENV === "production" && process.env.FORCE_SECURE_COOKIES === "true",
  });
}

export function clearPatientCookie(res: NextResponse) {
  res.cookies.set(PATIENT_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function requireStaff(roles: UserRole[] = ["DOCTOR", "ADMIN", "TRIAGE"]) {
  const session = await getStaffSession();
  if (!session) {
    return { session: null, error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  if (!roles.includes(session.role)) {
    return { session: null, error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { session, error: null };
}

export async function requirePatientOrStaff(patientId: string, staffRoles: UserRole[] = ["DOCTOR", "ADMIN", "TRIAGE"]) {
  const staff = await getStaffSession();
  if (staff && staffRoles.includes(staff.role)) {
    return { staff, patient: null, error: null };
  }
  const patient = await getPatientSession();
  if (patient && patient.patientId === patientId) {
    return { staff: null, patient, error: null };
  }
  return {
    staff: null,
    patient: null,
    error: NextResponse.json({ error: "Unauthorized access to patient record" }, { status: 401 }),
  };
}
