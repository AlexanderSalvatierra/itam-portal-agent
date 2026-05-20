import { Router, Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import {
  BackupChecklistRequest,
  BackupScanItem,
  RotValidationResult,
} from "../../types";
import { isRotFile, scanFolderForRot } from "../../utils/rotValidator";

const router = Router();
const prisma = new PrismaClient();

router.get("/users", async (_req: Request, res: Response) => {
  const users = await prisma.user.findMany({
    include: { assets: true },
    orderBy: { displayName: "asc" },
  });
  res.json(users);
});

router.get("/users/non-compliant", async (_req: Request, res: Response) => {
  const users = await prisma.user.findMany({
    include: {
      assets: {
        where: { complianceStatus: "NON_COMPLIANT" },
      },
    },
    orderBy: { displayName: "asc" },
  });
  const nonCompliant = users.filter((u) => u.assets.length > 0);
  res.json(nonCompliant);
});

router.get("/sessions", async (_req: Request, res: Response) => {
  const sessions = await prisma.schedulingSession.findMany({
    include: { user: true },
    orderBy: { scheduledDate: "asc" },
  });
  res.json(sessions);
});

router.get("/sessions/:userId", async (req: Request, res: Response) => {
  const sessions = await prisma.schedulingSession.findMany({
    where: { userId: req.params.userId },
    include: { user: true },
    orderBy: { scheduledDate: "asc" },
  });
  res.json(sessions);
});

router.post("/sessions", async (req: Request, res: Response) => {
  const { userId, scheduledDate, durationMin, notes } = req.body;

  if (!userId || !scheduledDate) {
    res.status(400).json({ error: "userId and scheduledDate are required" });
    return;
  }

  const session = await prisma.schedulingSession.create({
    data: {
      userId,
      scheduledDate: new Date(scheduledDate),
      durationMin: durationMin || 60,
      notes: notes || null,
    },
    include: { user: true },
  });

  res.status(201).json(session);
});

router.patch("/sessions/:id/status", async (req: Request, res: Response) => {
  const { status } = req.body;

  if (!status) {
    res.status(400).json({ error: "status is required" });
    return;
  }

  const session = await prisma.schedulingSession.update({
    where: { id: req.params.id },
    data: { status },
    include: { user: true },
  });

  res.json(session);
});

router.post("/backup/validate", (req: Request, res: Response) => {
  const { scanPath } = req.body as { scanPath: string };

  if (!scanPath) {
    res.status(400).json({ error: "scanPath is required" });
    return;
  }

  const result: RotValidationResult = isRotFile(scanPath);
  res.json(result);
});

router.post("/backup/scan", (req: Request, res: Response) => {
  const { items } = req.body as { items: BackupScanItem[] };

  if (!Array.isArray(items)) {
    res.status(400).json({ error: "items array is required" });
    return;
  }

  const scanned = scanFolderForRot(items);
  const nonRot = scanned.filter((i) => !i.isRot);
  const rotItems = scanned.filter((i) => i.isRot);

  res.json({
    total: scanned.length,
    nonRotCount: nonRot.length,
    rotExcludedCount: rotItems.length,
    rotExcluded: rotItems.map((i) => ({
      path: i.path,
      reason: i.rotReason,
    })),
    approvedItems: nonRot,
  });
});

router.post("/backup/create-task", async (req: Request, res: Response) => {
  const body = req.body as BackupChecklistRequest;

  if (!body.userId || !body.assetId || !body.scanPath) {
    res
      .status(400)
      .json({ error: "userId, assetId, and scanPath are required" });
    return;
  }

  const rotExcluded = body.approvedFolders
    .filter((f) => isRotFile(f).isRot)
    .map((f) => f);

  const task = await prisma.backupTask.create({
    data: {
      userId: body.userId,
      assetId: body.assetId,
      scanPath: body.scanPath,
      foldersApproved: body.approvedFolders,
      rotExcluded,
    },
  });

  res.status(201).json(task);
});

router.get("/backup/tasks/:userId", async (req: Request, res: Response) => {
  const tasks = await prisma.backupTask.findMany({
    where: { userId: req.params.userId },
    include: { asset: true, user: true },
    orderBy: { createdAt: "desc" },
  });
  res.json(tasks);
});

export default router;
