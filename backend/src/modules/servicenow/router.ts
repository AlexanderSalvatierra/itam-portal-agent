import { Router, Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import {
  ServiceNowImportPayload,
  ServiceNowApiResponse,
  PDFMetadata,
  SignatureData,
} from "../../types";
import { buildPdfPayload } from "../../utils/pdfGenerator";

const router = Router();
const prisma = new PrismaClient();

const SERVICENOW_API = process.env.SERVICENOW_INSTANCE_URL || "https://americas.service-now.mock";
const IMPORT_SET_ENDPOINT =
  process.env.SERVICENOW_IMPORT_SET_ENDPOINT || "/api/now/import/sn_itam_asset_import";

router.post("/sync", async (req: Request, res: Response) => {
  const {
    userId,
    serialNumber,
    ram,
    ssdModel,
    hostname,
    model,
    technicianId,
    signatureData,
  } = req.body;

  if (!userId || !serialNumber) {
    res.status(400).json({ error: "userId and serialNumber are required" });
    return;
  }

  const metadata: PDFMetadata = {
    userId,
    serialNumber,
    ram: ram || "N/A",
    ssdModel: ssdModel || "N/A",
    hostname: hostname || "N/A",
    model: model || "N/A",
    date: new Date().toISOString(),
    technicianId: technicianId || "system",
  };

  const pdfBase64 = buildPdfPayload(metadata);

  const importPayload: ServiceNowImportPayload = {
    u_user_id: userId,
    u_serial_number: serialNumber,
    u_ram: metadata.ram,
    u_ssd_model: metadata.ssdModel,
    u_compliance_status: "In Use - Compliant",
    u_asset_ci_state: "In Use - Compliant",
    u_pdf_attachment: pdfBase64,
    u_signature_data: signatureData
      ? JSON.stringify(signatureData)
      : undefined,
  };

  const mockResponse: ServiceNowApiResponse = {
    result: {
      import_set: "ISET0001001",
      staging_table: "u_sn_itam_asset_import",
      status: "inserted",
      sys_id: `sys-${Date.now()}`,
    },
  };

  const asset = await prisma.asset.findUnique({
    where: { serialNumber },
  });

  if (asset) {
    await prisma.asset.update({
      where: { serialNumber },
      data: { complianceStatus: "COMPLIANT" },
    });
  }

  const record = await prisma.serviceNowRecord.create({
    data: {
      assetId: asset?.id || "unknown",
      importSetId: mockResponse.result.import_set,
      pdfBase64,
      signatureData: signatureData
        ? JSON.stringify(signatureData)
        : null,
      syncStatus: "SYNCED",
      syncedAt: new Date(),
    },
    include: { asset: true },
  });

  res.json({
    message: "ServiceNow sync successful",
    importSet: mockResponse.result,
    record,
  });
});

router.post("/signature/save", async (req: Request, res: Response) => {
  const data = req.body as SignatureData;

  if (!data.assetId || !data.userId || !data.technicianId) {
    res
      .status(400)
      .json({ error: "assetId, userId, and technicianId are required" });
    return;
  }

  if (!data.strokes || data.strokes.length === 0) {
    res
      .status(400)
      .json({ error: "At least one signature stroke is required" });
    return;
  }

  const record = await prisma.serviceNowRecord.create({
    data: {
      assetId: data.assetId,
      signatureData: JSON.stringify(data.strokes),
      syncStatus: "PENDING",
      pdfBase64: null,
    },
  });

  res.status(201).json({
    message: "Signature saved successfully",
    record,
  });
});

router.get("/records", async (_req: Request, res: Response) => {
  const records = await prisma.serviceNowRecord.findMany({
    include: { asset: true },
    orderBy: { createdAt: "desc" },
  });
  res.json(records);
});

router.get("/records/:assetId", async (req: Request, res: Response) => {
  const records = await prisma.serviceNowRecord.findMany({
    where: { assetId: req.params.assetId },
    include: { asset: true },
    orderBy: { createdAt: "desc" },
  });
  res.json(records);
});

export default router;
