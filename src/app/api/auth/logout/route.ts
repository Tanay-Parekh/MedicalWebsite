import { NextResponse } from "next/server";
import { clearStaffCookie, getStaffSession } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export async function POST() {
  const session = await getStaffSession();
  if (session) {
    await logAudit({
      actorId: session.userId,
      actorRole: session.role,
      actorName: session.name,
      action: "STAFF_LOGOUT",
      resourceType: "User",
      resourceId: session.userId,
    });
  }
  const res = NextResponse.json({ ok: true });
  clearStaffCookie(res);
  return res;
}
