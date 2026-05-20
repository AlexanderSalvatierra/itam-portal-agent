export type PurdueLevel = "LEVEL_0" | "LEVEL_1" | "LEVEL_2" | "LEVEL_3" | "LEVEL_4" | "LEVEL_5";
export type ComplianceStatus = "COMPLIANT" | "NON_COMPLIANT" | "IN_PROGRESS" | "QUARANTINED";

export interface XensamDevice {
  serialNumber: string;
  hostname: string;
  manufacturer: string;
  model: string;
  ramSize: string;
  ssdModel: string;
  osVersion: string;
  purdueLevel: string;
  lastSeen: string;
}

export interface XensamApiResponse {
  devices: XensamDevice[];
  totalCount: number;
  page: number;
}

export interface PurduePrioritizedDevice extends XensamDevice {
  urgencyScore: number;
  complianceStatus: ComplianceStatus;
}

export interface MttrReport {
  totalRepairs: number;
  totalRepairTime: number;
  mttr: number;
  slaReductionTarget: number;
  slaReductionAchieved: number;
}

export interface NonCompliantFilter {
  devices: PurduePrioritizedDevice[];
  count: number;
  threshold: number;
}

export interface RotValidationResult {
  path: string;
  isRot: boolean;
  reason: string;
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

export interface BackupChecklistRequest {
  userId: string;
  assetId: string;
  scanPath: string;
  approvedFolders: string[];
}

export interface ESDConfirmation {
  assetId: string;
  technicianId: string;
  confirmed: boolean;
  timestamp: string;
}

export interface DisassemblyGuide {
  model: string;
  steps: string[];
  diagramUrls: string[];
  tools: string[];
}

export interface CloneProgress {
  sessionId: string;
  progress: number;
  status: "IDLE" | "CLONING" | "VERIFYING" | "COMPLETE" | "FAILED";
  bytesCloned: number;
  totalBytes: number;
  speed: number;
}

export interface DomainJoinResult {
  hostname: string;
  domain: string;
  success: boolean;
  bitlockerPinSet: boolean;
  commandsExecuted: string[];
}

export interface ServiceNowImportPayload {
  u_user_id: string;
  u_serial_number: string;
  u_ram: string;
  u_ssd_model: string;
  u_compliance_status: string;
  u_asset_ci_state: string;
  u_pdf_attachment?: string;
  u_signature_data?: string;
}

export interface ServiceNowApiResponse {
  result: {
    import_set: string;
    staging_table: string;
    status: string;
    sys_id: string;
  };
}

export interface PDFMetadata {
  userId: string;
  serialNumber: string;
  ram: string;
  ssdModel: string;
  hostname: string;
  model: string;
  date: string;
  technicianId: string;
}

export interface SignatureData {
  assetId: string;
  userId: string;
  technicianId: string;
  strokes: SignatureStroke[];
  timestamp: string;
}

export interface SignatureStroke {
  points: { x: number; y: number }[];
  color: string;
  width: number;
}

export interface WebSocketMessage {
  type: "CLONE_PROGRESS" | "LOG_UPDATE" | "ERROR" | "STEP_CHANGE";
  sessionId: string;
  payload: Record<string, unknown>;
  timestamp: string;
}
