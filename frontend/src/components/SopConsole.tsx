import { useState, useEffect, useCallback, useRef } from "react";
import { api } from "../hooks/api";
import { useWebSocket } from "../hooks/useWebSocket";
import {
  SopSessionData,
  DisassemblyGuide,
  CloneProgressPayload,
} from "../types";

const STEPS = [
  {
    key: "ESD_CONFIRMATION" as const,
    label: "1. Confirmación ESD",
    description: "Confirmación de pulsera antiestática",
  },
  {
    key: "DISASSEMBLY" as const,
    label: "2. Desarme",
    description: "Extracción física y diagramas",
  },
  {
    key: "CLONE_PROGRESS" as const,
    label: "3. Clonado",
    description: "Progreso de clonado de disco",
  },
  {
    key: "DOMAIN_JOIN" as const,
    label: "4. Join Domain + BitLocker",
    description: "Unir a dominio y configurar PIN",
  },
];

export default function SopConsole() {
  const [assetId, setAssetId] = useState("");
  const [technicianId, setTechnicianId] = useState("");
  const [session, setSession] = useState<SopSessionData | null>(null);
  const [esdChecked, setEsdChecked] = useState(false);
  const [selectedModel, setSelectedModel] = useState("");
  const [disassemblyGuide, setDisassemblyGuide] =
    useState<DisassemblyGuide | null>(null);
  const [cloneProgress, setCloneProgress] = useState(0);
  const [cloneStatus, setCloneStatus] = useState("IDLE");
  const [bitlockerPin, setBitlockerPin] = useState("");
  const [logs, setLogs] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const logsEndRef = useRef<HTMLDivElement>(null);

  const handleWsMessage = useCallback(
    (msg: { type: string; payload: Record<string, unknown> }) => {
      if (msg.type === "CLONE_PROGRESS") {
        const p = msg.payload as unknown as CloneProgressPayload;
        setCloneProgress(p.progress);
        setCloneStatus(p.status);
      }
      if (msg.type === "LOG_UPDATE") {
        setLogs((prev) => [
          ...prev,
          `[WS] ${(msg.payload.message as string) || ""}`,
        ]);
      }
    },
    []
  );

  useWebSocket(session?.id ?? null, handleWsMessage);

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  const addLog = (msg: string) => {
    setLogs((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  const handleEsdConfirm = async () => {
    if (!esdChecked || !assetId || !technicianId) {
      setError("Debe marcar la confirmación ESD, y proporcionar Asset ID y Technician ID");
      return;
    }

    setLoading(true);
    setError(null);
    addLog("Enviando confirmación ESD...");

    try {
      const newSession = await api.post<SopSessionData>("/sop/esd-confirm", {
        assetId,
        technicianId,
        confirmed: true,
      });
      setSession(newSession);
      addLog("ESD confirmado. Avanzando a desarme.");
      setMessage("ESD confirmado correctamente");
    } catch (err) {
      setError(err instanceof Error ? err.message : "ESD confirmation failed");
    } finally {
      setLoading(false);
    }
  };

  const handleLoadGuide = async () => {
    if (!selectedModel) return;

    try {
      const guide = await api.get<DisassemblyGuide>(
        `/sop/disassembly/${encodeURIComponent(selectedModel)}`
      );
      setDisassemblyGuide(guide);
      addLog(`Guía de desarme cargada: ${selectedModel}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load guide");
    }
  };

  const handleDisassemblyComplete = async () => {
    if (!session) return;

    try {
      await api.post("/sop/disassembly/advance", {
        sessionId: session.id,
        model: selectedModel,
      });
      setSession((prev) =>
        prev ? { ...prev, currentStep: "CLONE_PROGRESS" } : prev
      );
      addLog("Desarme completado. Iniciando clonado...");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to advance step"
      );
    }
  };

  const handleStartClone = async () => {
    if (!session) return;

    try {
      await api.post("/sop/clone/start", { sessionId: session.id });
      setCloneStatus("CLONING");
      addLog("Clonado iniciado (dd simulado)...");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Clone start failed");
    }
  };

  const handleDomainJoin = async () => {
    if (!session || !bitlockerPin || bitlockerPin.length < 6) {
      setError("BitLocker PIN debe tener al menos 6 caracteres");
      return;
    }

    setLoading(true);
    try {
      const result = await api.post<{
        session: SopSessionData;
        result: { success: boolean; hostname: string };
      }>("/sop/domain-join", {
        sessionId: session.id,
        bitlockerPin,
      });

      setSession(result.session);
      addLog(
        `Unido a Americas.mittalco.com. BitLocker PIN configurado. Hostname: ${result.result.hostname}`
      );
      setMessage("Dominio unido y BitLocker configurado exitosamente");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Domain join failed");
    } finally {
      setLoading(false);
    }
  };

  const getCurrentStepIndex = (): number => {
    if (!session) return 0;
    const idx = STEPS.findIndex((s) => s.key === session.currentStep);
    return idx >= 0 ? idx + 1 : 1;
  };

  const currentStepIdx = getCurrentStepIndex();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      {/* Step indicator */}
      <div className="lg:col-span-1">
        <div className="card sticky top-4">
          <h3 className="text-lg font-semibold mb-4">Pasos SOP</h3>
          <ol className="space-y-3">
            {STEPS.map((step, idx) => {
              const isActive = session && idx + 1 <= currentStepIdx;
              const isCurrent = session && idx + 1 === currentStepIdx;

              return (
                <li
                  key={step.key}
                  className={`flex items-start gap-3 ${
                    isCurrent
                      ? "text-mittal-blue font-semibold"
                      : isActive
                      ? "text-green-600"
                      : "text-gray-400"
                  }`}
                >
                  <span
                    className={`flex-shrink-0 h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold ${
                      isCurrent
                        ? "bg-mittal-blue text-white"
                        : isActive
                        ? "bg-green-500 text-white"
                        : "bg-gray-200 text-gray-500"
                    }`}
                  >
                    {isActive ? "✓" : idx + 1}
                  </span>
                  <div>
                    <div className="text-sm">{step.label}</div>
                    <div className="text-xs opacity-70">
                      {step.description}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      {/* Main content */}
      <div className="lg:col-span-3 space-y-4">
        {!session && (
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">
              Paso 1: Confirmación de pulsera antiestática (ESD)
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Technician ID
                </label>
                <input
                  type="text"
                  className="input-field"
                  value={technicianId}
                  onChange={(e) => setTechnicianId(e.target.value)}
                  placeholder="ID del técnico"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Asset ID (Serial Number)
                </label>
                <input
                  type="text"
                  className="input-field"
                  value={assetId}
                  onChange={(e) => setAssetId(e.target.value)}
                  placeholder="SN-DELL-3050-001"
                />
              </div>

              <label className="flex items-center gap-3 p-3 border rounded-md cursor-pointer hover:bg-gray-50">
                <input
                  type="checkbox"
                  checked={esdChecked}
                  onChange={(e) => setEsdChecked(e.target.checked)}
                  className="h-5 w-5 text-mittal-accent rounded"
                />
                <span className="text-sm font-medium">
                  Confirmo que llevo puesta la pulsera antiestática (ESD) y estoy
                  conectado a tierra
                </span>
              </label>

              {error && (
                <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
                  {error}
                </div>
              )}

              <button
                className="btn-primary w-full"
                disabled={!esdChecked || !assetId || !technicianId || loading}
                onClick={handleEsdConfirm}
              >
                {loading ? "Confirmando..." : "Confirmar ESD y Continuar"}
              </button>
            </div>
          </div>
        )}

        {session && session.currentStep === "DISASSEMBLY" && (
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">
              Paso 2: Extracción física y diagramas de desarme
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Modelo del equipo
                </label>
                <div className="flex gap-2">
                  <select
                    className="input-field"
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                  >
                    <option value="">Seleccionar modelo...</option>
                    <option value="Dell OptiPlex 3050">
                      Dell OptiPlex 3050
                    </option>
                    <option value="HP ProBook 450 G8">
                      HP ProBook 450 G8
                    </option>
                  </select>
                  <button
                    className="btn-primary whitespace-nowrap"
                    onClick={handleLoadGuide}
                    disabled={!selectedModel}
                  >
                    Cargar guía
                  </button>
                </div>
              </div>

              {disassemblyGuide && (
                <div className="bg-gray-50 border border-gray-200 rounded-md p-4">
                  <h4 className="font-semibold mb-2">{disassemblyGuide.model}</h4>

                  <div className="mb-3">
                    <span className="text-sm font-medium text-gray-600">
                      Herramientas:{" "}
                    </span>
                    <span className="text-sm">
                      {disassemblyGuide.tools.join(", ")}
                    </span>
                  </div>

                  <ol className="space-y-2 mb-3">
                    {disassemblyGuide.steps.map((step, i) => (
                      <li key={i} className="text-sm flex gap-2">
                        <span className="text-mittal-accent font-bold">
                          {i + 1}.
                        </span>
                        {step}
                      </li>
                    ))}
                  </ol>

                  {disassemblyGuide.diagramUrls.length > 0 && (
                    <div className="bg-gray-200 border border-dashed border-gray-400 rounded p-8 text-center text-sm text-gray-500">
                      Diagrama: {disassemblyGuide.diagramUrls[0]}
                    </div>
                  )}
                </div>
              )}

              <button
                className="btn-primary w-full"
                disabled={!disassemblyGuide}
                onClick={handleDisassemblyComplete}
              >
                Completar desarme y continuar
              </button>
            </div>
          </div>
        )}

        {session && session.currentStep === "CLONE_PROGRESS" && (
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">
              Paso 3: Progreso de clonado
            </h3>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>Progreso</span>
                  <span className="font-bold">{cloneProgress}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      cloneStatus === "COMPLETE"
                        ? "bg-green-500"
                        : cloneStatus === "VERIFYING"
                        ? "bg-yellow-500"
                        : cloneStatus === "FAILED"
                        ? "bg-red-500"
                        : "bg-mittal-accent"
                    }`}
                    style={{ width: `${cloneProgress}%` }}
                  />
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  Estado: {cloneStatus} | Fuente: WebSocket (simulado)
                </div>
              </div>

              <div className="flex gap-2">
                {cloneStatus === "IDLE" && (
                  <button className="btn-success" onClick={handleStartClone}>
                    Iniciar clonado
                  </button>
                )}

                {cloneStatus === "COMPLETE" && (
                  <button
                    className="btn-primary"
                    onClick={async () => {
                      setSession((prev) =>
                        prev
                          ? { ...prev, currentStep: "DOMAIN_JOIN" }
                          : prev
                      );
                    }}
                  >
                    Continuar a Domain Join
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {session && session.currentStep === "DOMAIN_JOIN" && (
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">
              Paso 4: Join a Americas.mittalco.com + BitLocker PIN
            </h3>

            <div className="space-y-4">
              <div className="bg-gray-50 border border-gray-200 rounded p-3 text-sm">
                <span className="font-medium">Dominio destino:</span>{" "}
                Americas.mittalco.com
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  BitLocker PIN (mín. 6 caracteres)
                </label>
                <input
                  type="password"
                  className="input-field"
                  value={bitlockerPin}
                  onChange={(e) => setBitlockerPin(e.target.value)}
                  placeholder="Ingrese PIN de BitLocker"
                />
              </div>

              {error && (
                <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
                  {error}
                </div>
              )}

              <button
                className="btn-primary w-full"
                disabled={!bitlockerPin || bitlockerPin.length < 6 || loading}
                onClick={handleDomainJoin}
              >
                {loading
                  ? "Ejecutando..."
                  : "Unir a dominio y configurar BitLocker"}
              </button>

              {message && (
                <div className="bg-green-50 border border-green-200 rounded p-3 text-sm text-green-700">
                  {message}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Logs panel */}
        {session && (
          <div className="card">
            <h3 className="text-sm font-semibold text-gray-600 mb-2">
              Log de comandos
            </h3>
            <div className="bg-gray-900 text-green-400 font-mono text-xs p-3 rounded h-48 overflow-y-auto">
              {logs.map((log, i) => (
                <div key={i}>{log}</div>
              ))}
              <div ref={logsEndRef} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
