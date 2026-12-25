import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { EntityVerifySchema } from "@/lib/validation";
import { requirePatientOrStaff } from "@/lib/auth";
import { evaluateLabAbnormality } from "@/lib/utils";
import { logAudit } from "@/lib/audit";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const entity = await prisma.extractedEntity.findUnique({ where: { id } });
    if (!entity) return NextResponse.json({ error: "Entity not found" }, { status: 404 });

    const auth = await requirePatientOrStaff(entity.patientId, ["DOCTOR", "ADMIN"]);
    if (auth.error) return auth.error;

    const body = await request.json();
    const parsed = EntityVerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid verification update" }, { status: 400 });
    }

    const newValue = parsed.data.value ?? entity.value;
    const newUnit = parsed.data.unit !== undefined ? parsed.data.unit : entity.unit;
    const newRef =
      parsed.data.referenceRange !== undefined ? parsed.data.referenceRange : entity.referenceRange;

    const isAbnormal =
      entity.category === "LAB_TEST"
        ? evaluateLabAbnormality(newValue, newUnit, newRef)
        : entity.isAbnormal;

    const updated = await prisma.extractedEntity.update({
      where: { id },
      data: {
        value: newValue,
        dosage: parsed.data.dosage !== undefined ? parsed.data.dosage : entity.dosage,
        frequency: parsed.data.frequency !== undefined ? parsed.data.frequency : entity.frequency,
        unit: newUnit,
        referenceRange: newRef,
        isAbnormal,
        verificationStatus: parsed.data.verificationStatus,
        originalValue:
          parsed.data.value && parsed.data.value !== entity.value
            ? entity.originalValue || entity.value
            : entity.originalValue,
        notes: parsed.data.notes !== undefined ? parsed.data.notes : entity.notes,
      },
    });

    // Update parent doc status if all entities reviewed
    const remaining = await prisma.extractedEntity.count({
      where: { documentId: entity.documentId, verificationStatus: "NEEDS_REVIEW" },
    });
    await prisma.uploadedDocument.update({
      where: { id: entity.documentId },
      data: { ocrStatus: remaining === 0 ? "VERIFIED" : "NEEDS_REVIEW" },
    });

    await logAudit({
      actorId: auth.staff?.userId ?? null,
      actorRole: auth.staff ? auth.staff.role : "PATIENT",
      actorName: auth.staff ? auth.staff.name : auth.patient?.fullName || "Patient",
      action: "OCR_ENTITY_UPDATED",
      resourceType: "ExtractedEntity",
      resourceId: entity.id,
      patientId: entity.patientId,
      details: { status: parsed.data.verificationStatus, name: entity.name },
    });

    return NextResponse.json({ entity: updated });
  } catch (err) {
    console.error("Entity update error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Failed to update extracted item" }, { status: 500 });
  }
}
