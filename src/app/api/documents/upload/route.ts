import { NextResponse } from "next/server";
import path from "path";
import fs from "fs/promises";
import { prisma } from "@/lib/prisma";
import { requirePatientOrStaff } from "@/lib/auth";
import { extractDocumentEntities, SAMPLE_DOCUMENTS_LIBRARY } from "@/lib/ai/document-ocr";
import { sanitizeFilename } from "@/lib/utils";
import { logAudit } from "@/lib/audit";

const ALLOWED_MIMES = new Set(["image/png", "image/jpeg", "image/webp", "application/pdf", "image/svg+xml"]);
const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8 MB

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") || "";

    // Branch A: JSON request for built-in sample document testing
    if (contentType.includes("application/json")) {
      const body = await request.json();
      const patientId = String(body.patientId || "");
      const sampleKey = String(body.sampleKey || "") as keyof typeof SAMPLE_DOCUMENTS_LIBRARY;
      if (!patientId || !SAMPLE_DOCUMENTS_LIBRARY[sampleKey]) {
        return NextResponse.json({ error: "Invalid sample document request" }, { status: 400 });
      }
      const auth = await requirePatientOrStaff(patientId);
      if (auth.error) return auth.error;

      const sample = SAMPLE_DOCUMENTS_LIBRARY[sampleKey];
      const { extraction, entitiesWithFlags, ocrMode } = await extractDocumentEntities({
        mimeType: "image/svg+xml",
        docType: sample.docType,
        fileName: sample.fileName,
        sampleKey,
      });

      const doc = await prisma.uploadedDocument.create({
        data: {
          patientId,
          docType: sample.docType,
          fileName: sample.fileName,
          mimeType: "image/svg+xml",
          fileSize: 2800,
          storagePath: `samples/${sample.fileName}`,
          docDate: extraction.docDate,
          isSample: true,
          ocrMode,
          ocrStatus: "NEEDS_REVIEW",
          rawText: extraction.rawText,
          patientNameFound: extraction.patientNameFound,
        },
      });

      if (entitiesWithFlags.length > 0) {
        await prisma.extractedEntity.createMany({
          data: entitiesWithFlags.map((e) => ({
            documentId: doc.id,
            patientId,
            category: e.category,
            name: e.name,
            value: e.value,
            dosage: e.dosage ?? null,
            frequency: e.frequency ?? null,
            unit: e.unit ?? null,
            referenceRange: e.referenceRange ?? null,
            isAbnormal: e.isAbnormal,
            confidence: e.confidence ?? null,
            verificationStatus: "NEEDS_REVIEW",
          })),
        });
      }

      await prisma.medicalTimelineEvent.create({
        data: {
          patientId,
          eventDate: extraction.docDate,
          dateKnown: Boolean(extraction.docDate),
          eventType: sample.docType,
          title: `${sample.title}`,
          description: `${entitiesWithFlags.length} extracted item(s) pending verification.`,
          sourceDocId: doc.id,
          sourceLabel: sample.fileName,
        },
      });

      await logAudit({
        actorRole: auth.staff ? auth.staff.role : "PATIENT",
        actorName: auth.staff ? auth.staff.name : auth.patient?.fullName || "Patient",
        action: "SAMPLE_DOCUMENT_EXTRACTED",
        resourceType: "UploadedDocument",
        resourceId: doc.id,
        patientId,
        details: { sampleKey, entities: entitiesWithFlags.length },
      });

      const fullDoc = await prisma.uploadedDocument.findUnique({
        where: { id: doc.id },
        include: { entities: true },
      });
      return NextResponse.json({ document: fullDoc }, { status: 201 });
    }

    // Branch B: Real multipart file upload
    const formData = await request.formData();
    const patientId = String(formData.get("patientId") || "");
    const docType = String(formData.get("docType") || "PRESCRIPTION") as
      | "PRESCRIPTION"
      | "LAB_REPORT"
      | "DISCHARGE_SUMMARY";
    const docDateRaw = formData.get("docDate");
    const docDateInput = docDateRaw ? String(docDateRaw).trim() : "";
    const file = formData.get("file") as File | null;

    if (!patientId || !file) {
      return NextResponse.json({ error: "Patient ID and file are required" }, { status: 400 });
    }

    const auth = await requirePatientOrStaff(patientId);
    if (auth.error) return auth.error;

    if (!ALLOWED_MIMES.has(file.type)) {
      return NextResponse.json(
        { error: "Unsupported file type. Allowed: PNG, JPG, WEBP, PDF." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json({ error: "File exceeds 8 MB limit." }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const safeName = `${Date.now()}_${sanitizeFilename(file.name)}`;
    const uploadsDir = path.join(process.cwd(), "storage", "uploads");
    await fs.mkdir(uploadsDir, { recursive: true });
    await fs.writeFile(path.join(uploadsDir, safeName), buffer);

    const { extraction, entitiesWithFlags, ocrMode } = await extractDocumentEntities({
      buffer,
      mimeType: file.type,
      docType,
      fileName: file.name,
    });

    const finalDocDate = docDateInput || extraction.docDate || null;

    const doc = await prisma.uploadedDocument.create({
      data: {
        patientId,
        docType,
        fileName: sanitizeFilename(file.name),
        mimeType: file.type,
        fileSize: file.size,
        storagePath: `uploads/${safeName}`,
        docDate: finalDocDate,
        isSample: false,
        ocrMode,
        ocrStatus: "NEEDS_REVIEW",
        rawText: extraction.rawText,
        patientNameFound: extraction.patientNameFound,
      },
    });

    if (entitiesWithFlags.length > 0) {
      await prisma.extractedEntity.createMany({
        data: entitiesWithFlags.map((e) => ({
          documentId: doc.id,
          patientId,
          category: e.category,
          name: e.name,
          value: e.value,
          dosage: e.dosage ?? null,
          frequency: e.frequency ?? null,
          unit: e.unit ?? null,
          referenceRange: e.referenceRange ?? null,
          isAbnormal: e.isAbnormal,
          confidence: e.confidence ?? null,
          verificationStatus: "NEEDS_REVIEW",
        })),
      });
    }

    await prisma.medicalTimelineEvent.create({
      data: {
        patientId,
        eventDate: finalDocDate,
        dateKnown: Boolean(finalDocDate),
        eventType: docType,
        title: `Uploaded ${docType.replace("_", " ")}: ${sanitizeFilename(file.name)}`,
        description:
          ocrMode === "GEMINI"
            ? `${entitiesWithFlags.length} field(s) extracted via Gemini multimodal OCR (review required).`
            : "Uploaded in Demo OCR mode — manual verification required (no values fabricated).",
        sourceDocId: doc.id,
        sourceLabel: sanitizeFilename(file.name),
      },
    });

    await logAudit({
      actorRole: auth.staff ? auth.staff.role : "PATIENT",
      actorName: auth.staff ? auth.staff.name : auth.patient?.fullName || "Patient",
      action: "DOCUMENT_UPLOADED",
      resourceType: "UploadedDocument",
      resourceId: doc.id,
      patientId,
      details: { docType, ocrMode, fileSize: file.size },
    });

    const fullDoc = await prisma.uploadedDocument.findUnique({
      where: { id: doc.id },
      include: { entities: true },
    });

    return NextResponse.json({ document: fullDoc }, { status: 201 });
  } catch (err) {
    console.error("Upload error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Failed to process uploaded document" }, { status: 500 });
  }
}
