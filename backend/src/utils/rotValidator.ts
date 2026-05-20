import { RotValidationResult, BackupScanItem } from "../types";

const ROT_EXTENSIONS = new Set([
  ".mp4", ".mp3", ".avi", ".mkv", ".mov", ".wmv",
  ".flac", ".wav", ".aac", ".wma", ".ogg",
]);

const ROT_FOLDERS = new Set([
  "Downloads", "Music", "Videos", "Pictures",
  "Temp", ".cache", "thumbnails",
]);

export function isRotFile(filePath: string): RotValidationResult {
  const fileName = filePath.split(/[/\\]/).pop() || "";
  const ext = fileName.includes(".")
    ? "." + fileName.split(".").pop()?.toLowerCase()
    : "";

  if (ROT_EXTENSIONS.has(ext)) {
    return { path: filePath, isRot: true, reason: `Media file excluded: ${ext}` };
  }

  const folderName = extractFolderName(filePath);
  if (folderName && ROT_FOLDERS.has(folderName)) {
    return {
      path: filePath,
      isRot: true,
      reason: `System/media folder excluded: ${folderName}`,
    };
  }

  return { path: filePath, isRot: false, reason: "" };
}

function extractFolderName(path: string): string | null {
  const parts = path.replace(/[/\\]+$/, "").split(/[/\\]/);
  if (parts.length >= 2) {
    const folderCandidate = parts[parts.length - 2];
    return folderCandidate || null;
  }
  return null;
}

export function scanFolderForRot(
  items: BackupScanItem[]
): BackupScanItem[] {
  return items.map((item) => {
    const result = isRotFile(item.path);
    return {
      ...item,
      isRot: result.isRot,
      rotReason: result.isRot ? result.reason : undefined,
    };
  });
}

export function filterNonRotItems(items: BackupScanItem[]): BackupScanItem[] {
  return items.filter((item) => !item.isRot);
}

export { ROT_EXTENSIONS, ROT_FOLDERS };
