import { useState } from "react";
import { api } from "../hooks/api";
import SignaturePad from "../components/SignaturePad";
import { SignatureStroke } from "../types";

interface SyncResult {
  message: string;
  importSet: {
    import_set: string;
    staging_table: string;
    status: string;
    sys_id: string;
  };
  record: {
    id: string;
    syncStatus: string;
  };
}

export default function SignaturePage() {
  const [userId, setUserId] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [ram, setRam] = useState("");
  const [ssdModel, setSsdModel] = useState("");
  const [hostname, setHostname] = useState("");
  const [model, setModel] = useState("");
  const [technicianId, setTechnicianId] = useState("");
  const [strokes, setStrokes] = useState<SignatureStroke[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [result, setResult] = useState<SyncResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSync = async () => {
    if (!userId || !serialNumber) {
      setError("User ID y Serial Number son obligatorios");
      return;
    }

    if (strokes.length === 0) {
      setError("Debe capturar una firma digital");
      return;
    }

    setSyncing(true);
    setError(null);
    setResult(null);

    try {
      const data = await api.post<SyncResult>("/servicenow/sync", {
        userId,
        serialNumber,
        ram,
        ssdModel,
        hostname,
        model,
        technicianId,
        signatureData: strokes,
      });

      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-mittal-blue">
        Firma Digital &amp; ServiceNow Sync
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card space-y-4">
          <h3 className="text-lg font-semibold">
            Datos del Resguardo de Equipo
          </h3>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                User ID *
              </label>
              <input
                className="input-field"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                placeholder="user-123"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Serial Number *
              </label>
              <input
                className="input-field"
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                placeholder="SN-DELL-3050-001"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Hostname
              </label>
              <input
                className="input-field"
                value={hostname}
                onChange={(e) => setHostname(e.target.value)}
                placeholder="SCADA-PLC01"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Modelo
              </label>
              <input
                className="input-field"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="Dell OptiPlex 3050"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                RAM
              </label>
              <input
                className="input-field"
                value={ram}
                onChange={(e) => setRam(e.target.value)}
                placeholder="8GB DDR4"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                SSD Model
              </label>
              <input
                className="input-field"
                value={ssdModel}
                onChange={(e) => setSsdModel(e.target.value)}
                placeholder="Samsung 860 EVO 256GB"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Technician ID
              </label>
              <input
                className="input-field"
                value={technicianId}
                onChange={(e) => setTechnicianId(e.target.value)}
                placeholder="tech-456"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Firma digital
            </label>
            <SignaturePad onSignatureReady={setStrokes} />
          </div>

          {error && (
            <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
              {error}
            </div>
          )}

          <button
            className="btn-primary w-full"
            disabled={syncing}
            onClick={handleSync}
          >
            {syncing ? "Sincronizando con ServiceNow..." : "Generar PDF y Sincronizar"}
          </button>
        </div>

        <div className="space-y-4">
          {result && (
            <div className="card border-green-200 bg-green-50">
              <h3 className="text-lg font-semibold text-green-800 mb-2">
                Sincronización Exitosa
              </h3>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="font-medium">Import Set:</span>{" "}
                  {result.importSet.import_set}
                </div>
                <div>
                  <span className="font-medium">Staging Table:</span>{" "}
                  {result.importSet.staging_table}
                </div>
                <div>
                  <span className="font-medium">Status:</span>{" "}
                  <span className="badge-success">
                    {result.importSet.status}
                  </span>
                </div>
                <div>
                  <span className="font-medium">Sys ID:</span>{" "}
                  <code className="text-xs bg-gray-200 px-1 rounded">
                    {result.importSet.sys_id}
                  </code>
                </div>
                <div>
                  <span className="font-medium">Estado del CI:</span>{" "}
                  <span className="badge-success">In Use - Compliant</span>
                </div>
              </div>
            </div>
          )}

          <div className="card">
            <h3 className="text-lg font-semibold mb-3">
              PDF: Resguardo de Equipo de Cómputo
            </h3>

            <div className="bg-gray-50 border border-gray-200 rounded p-4 text-sm font-mono whitespace-pre-wrap">
              <div className="font-bold text-center mb-2">
                RESGUARDO DE EQUIPO DE CÓMPUTO
              </div>
              <div className="text-center text-xs text-gray-500 mb-3">
                Mittal Steel Americas - IT Asset Management
              </div>
              <div className="space-y-1">
                <div>
                  <span className="font-medium">User ID:</span>{" "}
                  {userId || "N/A"}
                </div>
                <div>
                  <span className="font-medium">Serial:</span>{" "}
                  {serialNumber || "N/A"}
                </div>
                <div>
                  <span className="font-medium">Hostname:</span>{" "}
                  {hostname || "N/A"}
                </div>
                <div>
                  <span className="font-medium">Model:</span> {model || "N/A"}
                </div>
                <div>
                  <span className="font-medium">RAM:</span> {ram || "N/A"}
                </div>
                <div>
                  <span className="font-medium">SSD:</span>{" "}
                  {ssdModel || "N/A"}
                </div>
                <div>
                  <span className="font-medium">Técnico:</span>{" "}
                  {technicianId || "N/A"}
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-gray-300 text-center text-xs text-gray-500">
                Firma digital adjunta en registro ServiceNow
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
