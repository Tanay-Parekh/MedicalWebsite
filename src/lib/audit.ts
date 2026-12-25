import { prisma } from "./prisma";

interface AuditInput {
  actorId?: string | null;
  actorRole: "PATIENT" | "DOCTOR" | "ADMIN" | "TRIAGE" | "SYSTEM";
  actorName: string;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  patientId?: string | null;
  details?: Record<string, unknown>;
}

export async function logAudit(input: AuditInput) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: input.actorId ?? null,
        actorRole: input.actorRole,
        actorName: input.actorName,
        action: input.action,
        resourceType: input.resourceType,
        resourceId: input.resourceId ?? null,
        patientId: input.patientId ?? null,
        detailsJson: input.details ? JSON.stringify(input.details) : null,
      },
    });
  } catch (err) {
    console.error("Failed to write audit log:", err instanceof Error ? err.message : "unknown");
  }
}
