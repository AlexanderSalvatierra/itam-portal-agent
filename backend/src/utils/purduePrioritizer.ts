import { XensamDevice, PurduePrioritizedDevice } from "../types";

export type PurdueLevel = "LEVEL_0" | "LEVEL_1" | "LEVEL_2" | "LEVEL_3" | "LEVEL_4" | "LEVEL_5";
export type ComplianceStatus = "COMPLIANT" | "NON_COMPLIANT" | "IN_PROGRESS" | "QUARANTINED";

const PURDUE_WEIGHTS: Record<PurdueLevel, number> = {
  LEVEL_0: 120,
  LEVEL_1: 100,
  LEVEL_2: 90,
  LEVEL_3: 60,
  LEVEL_4: 40,
  LEVEL_5: 20,
};

const PURDUE_CRITICALITY_THRESHOLD = 70;

export function assignUrgencyScore(device: XensamDevice): PurduePrioritizedDevice {
  const baseWeight = PURDUE_WEIGHTS[device.purdueLevel as PurdueLevel];

  const lastSeenPenalty = calculateLastSeenPenalty(device.lastSeen);

  const urgencyScore = Math.min(baseWeight + lastSeenPenalty, 150);

  const complianceStatus: ComplianceStatus =
    urgencyScore >= PURDUE_CRITICALITY_THRESHOLD
      ? "NON_COMPLIANT"
      : "COMPLIANT";

  return {
    ...device,
    urgencyScore,
    complianceStatus,
  };
}

function calculateLastSeenPenalty(lastSeen: string): number {
  const now = new Date();
  const lastSeenDate = new Date(lastSeen);
  const diffDays = Math.floor(
    (now.getTime() - lastSeenDate.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays > 90) return 30;
  if (diffDays > 30) return 15;
  if (diffDays > 7) return 5;
  return 0;
}

export function prioritizeDevices(
  devices: XensamDevice[]
): PurduePrioritizedDevice[] {
  return devices
    .map(assignUrgencyScore)
    .sort((a, b) => b.urgencyScore - a.urgencyScore);
}

export function filterNonCompliant(
  devices: PurduePrioritizedDevice[]
): PurduePrioritizedDevice[] {
  return devices.filter((d) => d.complianceStatus === "NON_COMPLIANT");
}

export function getPurdueLevelLabel(level: PurdueLevel): string {
  const labels: Record<PurdueLevel, string> = {
    LEVEL_0: "Proceso Físico / Field I/O",
    LEVEL_1: "Control Básico (PLC/RTU)",
    LEVEL_2: "Control Supervisor (SCADA/HMI)",
    LEVEL_3: "Manufactura / Historian",
    LEVEL_4: "Negocio / ERP",
    LEVEL_5: "Enterprise / Internet DMZ",
  };
  return labels[level];
}

export function canExposeToInternet(level: PurdueLevel): boolean {
  return level === "LEVEL_5";
}

export { PURDUE_WEIGHTS, PURDUE_CRITICALITY_THRESHOLD };
