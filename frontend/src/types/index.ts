export interface Device {
  serialNumber: string;
  hostname: string;
  manufacturer: string;
  model: string;
  ramSize: string;
  ssdModel: string;
  osVersion: string;
  purdueLevel: string;
  lastSeen: string;
  urgencyScore: number;
  complianceStatus: string;
}

export interface UserData {
  id: string;
  username: string;
  email: string;
  displayName: string;
  department: string;
  assets: Device[];
}

export interface SchedulingSlot {
  id: string;
  userId: string;
  user: { id: string; username: string; displayName: string; email: string };
  scheduledDate: string;
  durationMin: number;
  notes: string | null;
  status: string;
}

export interface BackupScanResult {
  total: number;
  nonRotCount: number;
  rotExcludedCount: number;
  rotExcluded: { path: string; reason: string }[];
  approvedItems: BackupScanItem[];
}

export interface BackupScanItem {
  path: string;
  name: string;
  isDirectory: boolean;
  size: number;
  modifiedAt: string;
  isRot: boolean;
  rotReason?: string;
}

export interface SopSessionData {
  id: string;
  assetId: string;
  technicianId: string;
  esdConfirmed: boolean;
  currentStep: "ESD_CONFIRMATION" | "DISASSEMBLY" | "CLONE_PROGRESS" | "DOMAIN_JOIN";
  disassemblyModel: string | null;
  cloneProgress: number;
  cloneStatus: string;
  domainJoined: boolean;
  bitlockerPinSet: boolean;
}

export interface CloneProgressPayload {
  sessionId: string;
  progress: number;
  status: string;
  bytesCloned: number;
  totalBytes: number;
  speed: number;
}

export interface SignaturePoint {
  x: number;
  y: number;
}

export interface SignatureStroke {
  points: SignaturePoint[];
  color: string;
  width: number;
}

export interface DisassemblyGuide {
  model: string;
  steps: string[];
  diagramUrls: string[];
  tools: string[];
}
