import { Router, Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import {
  CloneProgress,
  DisassemblyGuide,
  DomainJoinResult,
} from "../../types";

const router = Router();
const prisma = new PrismaClient();

const DISASSEMBLY_GUIDES: Record<string, DisassemblyGuide> = {
  "Dell OptiPlex 3050": {
    model: "Dell OptiPlex 3050",
    steps: [
      "1. Desconectar todos los cables (power, display, USB, network).",
      "2. Retirar los 2 tornillos de mariposa del panel lateral.",
      "3. Deslizar el panel lateral hacia atrás y retirar.",
      "4. Desconectar el cable SATA y el cable de poder del SSD.",
      "5. Retirar el tornillo del bracket del SSD.",
      "6. Extraer la unidad SSD del bracket.",
      "7. Retirar los clips de la RAM para extraer los módulos.",
    ],
    diagramUrls: ["/diagrams/dell-optiplex-3050-disassembly.png"],
    tools: ["Destornillador Phillips #1", "Pulsera antiestática (ESD)"],
  },
  "HP ProBook 450 G8": {
    model: "HP ProBook 450 G8",
    steps: [
      "1. Apagar el equipo y desconectar el cargador.",
      "2. Retirar los 8 tornillos Phillips de la cubierta inferior.",
      "3. Usar una herramienta de plástico para desenganchar la cubierta inferior.",
      "4. Desconectar la batería del motherboard.",
      "5. Retirar el tornillo del SSD M.2.",
      "6. Extraer el SSD M.2 con cuidado en ángulo de 30°.",
      "7. Retirar la RAM empujando los clips laterales hacia afuera.",
    ],
    diagramUrls: ["/diagrams/hp-probook-450-g8-disassembly.png"],
    tools: [
      "Destornillador Phillips #0",
      "Herramienta de apertura plástica (spudger)",
      "Pulsera antiestática (ESD)",
    ],
  },
};

router.get("/esd-status/:sessionId", async (req: Request, res: Response) => {
  const session = await prisma.sopSession.findUnique({
    where: { id: req.params.sessionId },
  });

  if (!session) {
    res.status(404).json({ error: "SOP session not found" });
    return;
  }

  res.json({ esdConfirmed: session.esdConfirmed });
});

router.post("/esd-confirm", async (req: Request, res: Response) => {
  const { assetId, technicianId, confirmed } = req.body;

  if (!assetId || !technicianId || confirmed !== true) {
    res.status(400).json({ error: "assetId, technicianId, and confirmed=true are required" });
    return;
  }

  const session = await prisma.sopSession.create({
    data: {
      assetId,
      technicianId,
      esdConfirmed: confirmed,
      currentStep: "DISASSEMBLY",
      commandsLog: [
        `[${new Date().toISOString()}] ESD confirmation: Technician ${technicianId} confirmed anti-static wristband.`,
      ],
    },
  });

  res.status(201).json(session);
});

router.get("/disassembly/:model", (_req: Request, res: Response) => {
  const model = decodeURIComponent(_req.params.model);
  const guide = DISASSEMBLY_GUIDES[model];

  if (!guide) {
    res.status(404).json({
      error: `No disassembly guide found for model: ${model}`,
      availableModels: Object.keys(DISASSEMBLY_GUIDES),
    });
    return;
  }

  res.json(guide);
});

router.post("/disassembly/advance", async (req: Request, res: Response) => {
  const { sessionId, model } = req.body;

  if (!sessionId) {
    res.status(400).json({ error: "sessionId is required" });
    return;
  }

  const session = await prisma.sopSession.update({
    where: { id: sessionId },
    data: {
      currentStep: "CLONE_PROGRESS",
      disassemblyModel: model || null,
      commandsLog: {
        push: `[${new Date().toISOString()}] Disassembly completed for model: ${model}.`,
      },
    },
  });

  res.json(session);
});

router.get("/clone-status/:sessionId", async (req: Request, res: Response) => {
  const session = await prisma.sopSession.findUnique({
    where: { id: req.params.sessionId },
  });

  if (!session) {
    res.status(404).json({ error: "SOP session not found" });
    return;
  }

  const progress: CloneProgress = {
    sessionId: session.id,
    progress: session.cloneProgress,
    status: session.cloneStatus as CloneProgress["status"],
    bytesCloned: session.cloneProgress * 1024 * 1024,
    totalBytes: 256 * 1024 * 1024 * 1024,
    speed: 450 * 1024 * 1024,
  };

  res.json(progress);
});

router.post("/clone/start", async (req: Request, res: Response) => {
  const { sessionId } = req.body;

  if (!sessionId) {
    res.status(400).json({ error: "sessionId is required" });
    return;
  }

  const session = await prisma.sopSession.update({
    where: { id: sessionId },
    data: {
      cloneStatus: "CLONING",
      cloneProgress: 0,
      commandsLog: {
        push: `[${new Date().toISOString()}] Clone iniciado: dd if=/dev/sda of=/dev/sdb bs=64K status=progress`,
      },
    },
  });

  res.json(session);
});

router.post("/domain-join", async (req: Request, res: Response) => {
  const { sessionId, bitlockerPin } = req.body;

  if (!sessionId) {
    res.status(400).json({ error: "sessionId is required" });
    return;
  }

  if (!bitlockerPin || typeof bitlockerPin !== "string" || bitlockerPin.length < 6) {
    res
      .status(400)
      .json({ error: "BitLocker PIN must be at least 6 characters" });
    return;
  }

  const commands = [
    `Add-Computer -DomainName "Americas.mittalco.com" -Credential (Get-Credential) -Restart`,
    `Enable-BitLocker -MountPoint "C:" -Pin $pin -TPMandPinProtector`,
    `manage-bde -protectors -add C: -Pin`,
  ];

  const session = await prisma.sopSession.update({
    where: { id: sessionId },
    data: {
      currentStep: "DOMAIN_JOIN",
      domainJoined: true,
      bitlockerPinSet: true,
      commandsLog: {
        push: commands.map(
          (c) => `[${new Date().toISOString()}] Executed: ${c}`
        ),
      },
    },
  });

  const result: DomainJoinResult = {
    hostname: "pending-asset-hostname",
    domain: "Americas.mittalco.com",
    success: true,
    bitlockerPinSet: true,
    commandsExecuted: commands,
  };

  res.json({ session, result });
});

router.get("/sessions/:sessionId", async (req: Request, res: Response) => {
  const session = await prisma.sopSession.findUnique({
    where: { id: req.params.sessionId },
  });

  if (!session) {
    res.status(404).json({ error: "SOP session not found" });
    return;
  }

  res.json(session);
});

export default router;
export { DISASSEMBLY_GUIDES };
