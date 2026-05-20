import { useState } from "react";
import { api } from "../hooks/api";
import { BackupScanItem, BackupScanResult } from "../types";

const MOCK_SCAN_ITEMS: BackupScanItem[] = [
  {
    path: "C:\\Users\\jdoe\\Documents\\report.docx",
    name: "report.docx",
    isDirectory: false,
    size: 245760,
    modifiedAt: "2025-03-01T10:00:00Z",
    isRot: false,
  },
  {
    path: "C:\\Users\\jdoe\\Documents\\budget.xlsx",
    name: "budget.xlsx",
    isDirectory: false,
    size: 512000,
    modifiedAt: "2025-02-28T14:00:00Z",
    isRot: false,
  },
  {
    path: "C:\\Users\\jdoe\\Videos\\training.mp4",
    name: "training.mp4",
    isDirectory: false,
    size: 520000000,
    modifiedAt: "2025-01-15T08:00:00Z",
    isRot: false,
  },
  {
    path: "C:\\Users\\jdoe\\Music\\playlist.mp3",
    name: "playlist.mp3",
    isDirectory: false,
    size: 8000000,
    modifiedAt: "2024-12-20T09:00:00Z",
    isRot: false,
  },
  {
    path: "C:\\Users\\jdoe\\Downloads\\installer.exe",
    name: "installer.exe",
    isDirectory: false,
    size: 15000000,
    modifiedAt: "2025-03-05T16:00:00Z",
    isRot: false,
  },
  {
    path: "C:\\Users\\jdoe\\Desktop\\projects.zip",
    name: "projects.zip",
    isDirectory: false,
    size: 100000000,
    modifiedAt: "2025-03-06T11:00:00Z",
    isRot: false,
  },
  {
    path: "C:\\Users\\jdoe\\Videos\\movie.avi",
    name: "movie.avi",
    isDirectory: false,
    size: 700000000,
    modifiedAt: "2024-10-01T20:00:00Z",
    isRot: false,
  },
];

export default function BackupChecklist() {
  const [scanPath, setScanPath] = useState("C:\\Users\\");
  const [scanResult, setScanResult] = useState<BackupScanResult | null>(null);
  const [approved, setApproved] = useState<Set<string>>(new Set());
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleScan = async () => {
    setScanning(true);
    setError(null);

    try {
      const result = await api.post<BackupScanResult>("/scheduling/backup/scan", {
        items: MOCK_SCAN_ITEMS.map((item) => ({
          ...item,
          path: item.path.replace("C:\\Users\\jdoe", scanPath + "jdoe"),
        })),
      });
      setScanResult(result);
      setApproved(
        new Set(result.approvedItems.map((i) => i.path))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Scan failed");
    } finally {
      setScanning(false);
    }
  };

  const toggleApproval = (path: string) => {
    setApproved((prev) => {
      const next = new Set(prev);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });
  };

  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024)
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  };

  return (
    <div className="space-y-4">
      <div className="card">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Ruta de escaneo local
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            className="input-field"
            value={scanPath}
            onChange={(e) => setScanPath(e.target.value)}
            placeholder="C:\Users\<user>\"
          />
          <button
            onClick={handleScan}
            className="btn-primary whitespace-nowrap"
            disabled={scanning || !scanPath}
          >
            {scanning ? "Escaneando..." : "Escanear"}
          </button>
        </div>
        {error && <div className="mt-2 text-sm text-red-600">{error}</div>}
      </div>

      {scanResult && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="card border-l-4 border-mittal-blue">
              <div className="text-2xl font-bold">{scanResult.total}</div>
              <div className="text-sm text-gray-500">Total archivos</div>
            </div>
            <div className="card border-l-4 border-mittal-success">
              <div className="text-2xl font-bold text-green-600">
                {scanResult.nonRotCount}
              </div>
              <div className="text-sm text-gray-500">Aprobados (no ROT)</div>
            </div>
            <div className="card border-l-4 border-mittal-danger">
              <div className="text-2xl font-bold text-red-600">
                {scanResult.rotExcludedCount}
              </div>
              <div className="text-sm text-gray-500">Excluidos (ROT)</div>
            </div>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold mb-3">
              Archivos excluidos automáticamente (ROT)
            </h3>
            {scanResult.rotExcluded.length === 0 ? (
              <p className="text-sm text-gray-500">
                No se encontraron archivos ROT
              </p>
            ) : (
              <ul className="space-y-2">
                {scanResult.rotExcluded.map((item) => (
                  <li
                    key={item.path}
                    className="flex items-center gap-2 text-sm bg-red-50 border border-red-100 rounded p-2"
                  >
                    <span className="text-red-500 font-bold">&#10007;</span>
                    <span className="font-mono text-xs flex-1 truncate">
                      {item.path}
                    </span>
                    <span className="text-red-600 text-xs">{item.reason}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold mb-3">
              Aprobación manual de carpetas críticas
            </h3>
            <p className="text-sm text-gray-500 mb-3">
              Marque las carpetas que desea respaldar. Las carpetas de sistema y
              archivos ROT han sido excluidos automáticamente.
            </p>

            <div className="space-y-2">
              {scanResult.approvedItems.map((item) => (
                <label
                  key={item.path}
                  className={`flex items-center gap-3 p-2 rounded border cursor-pointer transition-colors ${
                    approved.has(item.path)
                      ? "border-green-300 bg-green-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={approved.has(item.path)}
                    onChange={() => toggleApproval(item.path)}
                    className="h-4 w-4 text-mittal-accent rounded"
                  />
                  <span className="font-mono text-xs flex-1 truncate">
                    {item.name}
                  </span>
                  <span className="text-xs text-gray-400">
                    {formatSize(item.size)}
                  </span>
                </label>
              ))}
            </div>

            <button
              className="btn-primary mt-4 w-full"
              disabled={approved.size === 0}
              onClick={() => {
                alert(
                  `Backup iniciado para ${approved.size} archivos en ${scanPath}`
                );
              }}
            >
              Iniciar Backup ({approved.size} archivos)
            </button>
          </div>
        </>
      )}
    </div>
  );
}
