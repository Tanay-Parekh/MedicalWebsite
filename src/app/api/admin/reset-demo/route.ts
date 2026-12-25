import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resetAndSeedDemoData } from "@/lib/demo-seed";
import { logAudit } from "@/lib/audit";

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // Non-browser CLI / same-origin server call without Origin header
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  // 1. Environment safety switch: allow disabling demo reset in non-demo deployments
  if (
    process.env.ALLOW_DEMO_RESET === "false" ||
    (process.env.NEXT_PUBLIC_DEMO_MODE === "false" && process.env.ALLOW_DEMO_RESET !== "true")
  ) {
    return NextResponse.json(
      { error: "Demo data reset is disabled in this environment." },
      { status: 403 }
    );
  }

  // 2. Same-origin CSRF check for browser requests
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request denied." }, { status: 403 });
  }

  // 3. Require authenticated ADMIN session
  const { session, error } = await requireStaff(["ADMIN"]);
  if (error || !session) return error!;

  try {
    // 4. Re-verify the acting admin still exists with ADMIN role in the database
    const adminUser = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { id: true, role: true, name: true },
    });

    if (!adminUser || adminUser.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Admin account could not be verified." },
        { status: 403 }
      );
    }

    const result = await resetAndSeedDemoData();

    await logAudit({
      actorRole: "ADMIN",
      actorName: adminUser.name,
      action: "DEMO_DATA_RESET_COMPLETED",
      resourceType: "System",
      details: { patientsSeeded: result.patientsSeeded },
    });

    return NextResponse.json({ ok: true, result });
  } catch (err) {
    console.error("Reset demo error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Failed to reset demo data" }, { status: 500 });
  }
}
