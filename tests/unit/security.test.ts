import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { resolveSessionSecret } from "@/lib/auth";

const mockRequireStaff = vi.fn();
const mockFindUnique = vi.fn();
const mockResetSeed = vi.fn();
const mockLogAudit = vi.fn();

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: (...args: unknown[]) => mockFindUnique(...args) },
  },
}));

vi.mock("@/lib/demo-seed", () => ({
  resetAndSeedDemoData: (...args: unknown[]) => mockResetSeed(...args),
}));

vi.mock("@/lib/audit", () => ({
  logAudit: (...args: unknown[]) => mockLogAudit(...args),
}));

describe("SESSION_SECRET Production Hardening", () => {
  it("throws in production when SESSION_SECRET is missing", () => {
    expect(() =>
      resolveSessionSecret({ NODE_ENV: "production", SESSION_SECRET: "" })
    ).toThrow(/Missing SESSION_SECRET/i);
  });

  it("throws in production when SESSION_SECRET is shorter than 32 characters", () => {
    expect(() =>
      resolveSessionSecret({ NODE_ENV: "production", SESSION_SECRET: "too-short-secret" })
    ).toThrow(/Invalid SESSION_SECRET/i);
  });

  it("throws in production when SESSION_SECRET is a known placeholder pattern", () => {
    expect(() =>
      resolveSessionSecret({
        NODE_ENV: "production",
        SESSION_SECRET: "example-local-dev-secret-change-in-production-9999",
      })
    ).toThrow(/Invalid SESSION_SECRET/i);
  });

  it("accepts a strong 32+ character secret in production", () => {
    const strong = "a9f4c2e8b1d70356e9a1c4f8b2d60731a9f4c2e8b1d70356e9a1c4f8b2d60731";
    expect(resolveSessionSecret({ NODE_ENV: "production", SESSION_SECRET: strong })).toBe(
      strong
    );
  });

  it("generates an ephemeral random secret in non-production when unset", () => {
    const s1 = resolveSessionSecret({ NODE_ENV: "test", SESSION_SECRET: undefined });
    const s2 = resolveSessionSecret({ NODE_ENV: "test", SESSION_SECRET: undefined });
    expect(s1.length).toBeGreaterThanOrEqual(64);
    expect(s1).toBe(s2);
  });
});

describe("POST /api/admin/reset-demo Authorization & Guards", () => {
  const originalAllow = process.env.ALLOW_DEMO_RESET;
  const originalDemo = process.env.NEXT_PUBLIC_DEMO_MODE;

  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.ALLOW_DEMO_RESET;
    process.env.NEXT_PUBLIC_DEMO_MODE = "true";
  });

  afterEach(() => {
    if (originalAllow === undefined) delete process.env.ALLOW_DEMO_RESET;
    else process.env.ALLOW_DEMO_RESET = originalAllow;
    if (originalDemo === undefined) delete process.env.NEXT_PUBLIC_DEMO_MODE;
    else process.env.NEXT_PUBLIC_DEMO_MODE = originalDemo;
  });

  it("returns 403 when ALLOW_DEMO_RESET=false", async () => {
    process.env.ALLOW_DEMO_RESET = "false";
    const { POST } = await import("@/app/api/admin/reset-demo/route");
    const req = new Request("http://127.0.0.1:3000/api/admin/reset-demo", { method: "POST" });
    const res = await POST(req);
    expect(res.status).toBe(403);
    expect(mockResetSeed).not.toHaveBeenCalled();
  });

  it("rejects cross-origin POST requests with 403", async () => {
    const { POST } = await import("@/app/api/admin/reset-demo/route");
    const req = new Request("http://127.0.0.1:3000/api/admin/reset-demo", {
      method: "POST",
      headers: { host: "127.0.0.1:3000", origin: "https://evil.example" },
    });
    const res = await POST(req);
    expect(res.status).toBe(403);
    expect(mockResetSeed).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated requests with 401", async () => {
    mockRequireStaff.mockResolvedValueOnce({
      session: null,
      error: new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 }),
    });
    const authMod = await import("@/lib/auth");
    const spy = vi.spyOn(authMod, "requireStaff").mockResolvedValueOnce({
      session: null,
      error: new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 }) as never,
    });
    const { POST } = await import("@/app/api/admin/reset-demo/route");
    const req = new Request("http://127.0.0.1:3000/api/admin/reset-demo", {
      method: "POST",
      headers: { host: "127.0.0.1:3000", origin: "http://127.0.0.1:3000" },
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
    expect(mockResetSeed).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it("rejects stale JWT when admin user no longer has ADMIN role in DB", async () => {
    const authMod = await import("@/lib/auth");
    const spy = vi.spyOn(authMod, "requireStaff").mockResolvedValueOnce({
      session: { userId: "u1", email: "a@b.c", name: "Ex Admin", role: "ADMIN" },
      error: null,
    });
    mockFindUnique.mockResolvedValueOnce({ id: "u1", role: "DOCTOR", name: "Ex Admin" });

    const { POST } = await import("@/app/api/admin/reset-demo/route");
    const req = new Request("http://127.0.0.1:3000/api/admin/reset-demo", {
      method: "POST",
      headers: { host: "127.0.0.1:3000", origin: "http://127.0.0.1:3000" },
    });
    const res = await POST(req);
    expect(res.status).toBe(403);
    expect(mockResetSeed).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});
