import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { LoginSchema } from "@/lib/validation";
import { createStaffToken, setStaffCookie, type UserRole } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid email or password format" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email.toLowerCase() },
    });

    if (!user) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!ok) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const sessionPayload = {
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role as UserRole,
      department: user.department,
    };

    const token = await createStaffToken(sessionPayload);
    const res = NextResponse.json({ user: sessionPayload });
    setStaffCookie(res, token);

    await logAudit({
      actorId: user.id,
      actorRole: sessionPayload.role,
      actorName: user.name,
      action: "STAFF_LOGIN",
      resourceType: "User",
      resourceId: user.id,
    });

    return res;
  } catch (err) {
    console.error("Login error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Unable to sign in right now" }, { status: 500 });
  }
}
