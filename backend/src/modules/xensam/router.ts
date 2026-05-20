import { Router, Request, Response } from "express";
import { getMockXensamData } from "./mockData";
import {
  prioritizeDevices,
  filterNonCompliant,
  assignUrgencyScore,
} from "../../utils/purduePrioritizer";
import { XensamDevice, NonCompliantFilter } from "../../types";

const router = Router();

router.get("/devices", (_req: Request, res: Response) => {
  const mockData = getMockXensamData();
  const prioritized = prioritizeDevices(mockData.devices);
  res.json({
    totalCount: mockData.totalCount,
    devices: prioritized,
  });
});

router.get("/devices/non-compliant", (_req: Request, res: Response) => {
  const { devices } = getMockXensamData();
  const prioritized = prioritizeDevices(devices);
  const nonCompliant = filterNonCompliant(prioritized);

  const result: NonCompliantFilter = {
    devices: nonCompliant,
    count: nonCompliant.length,
    threshold: 70,
  };

  res.json(result);
});

router.get("/devices/:serialNumber", (req: Request, res: Response) => {
  const { devices } = getMockXensamData();
  const device = devices.find(
    (d) => d.serialNumber === req.params.serialNumber
  );

  if (!device) {
    res.status(404).json({ error: "Device not found" });
    return;
  }

  const prioritized = assignUrgencyScore(device);
  res.json(prioritized);
});

router.post("/devices/prioritize", (req: Request, res: Response) => {
  const { devices } = req.body as { devices: XensamDevice[] };

  if (!Array.isArray(devices) || devices.length === 0) {
    res.status(400).json({ error: "Invalid payload: devices array required" });
    return;
  }

  const prioritized = prioritizeDevices(devices);
  res.json({ devices: prioritized });
});

export default router;
