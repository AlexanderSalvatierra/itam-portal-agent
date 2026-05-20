import { useEffect, useState } from "react";
import { api } from "../hooks/api";
import { Device } from "../types";

const PURDUE_LABELS: Record<string, string> = {
  LEVEL_0: "Proc. Físico (I/O)",
  LEVEL_1: "Control Básico (PLC/RTU)",
  LEVEL_2: "Supervisor (SCADA/HMI)",
  LEVEL_3: "Manufactura (Historian)",
  LEVEL_4: "Negocio (ERP)",
  LEVEL_5: "Enterprise (DMZ)",
};

export default function DevicesPage() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [filter, setFilter] = useState<"all" | "non-compliant">("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const endpoint =
          filter === "non-compliant"
            ? "/xensam/devices/non-compliant"
            : "/xensam/devices";

        const data = await api.get<{ devices: Device[] }>(endpoint);
        setDevices(data.devices);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [filter]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin h-8 w-8 border-4 border-mittal-blue border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error) {
    return <div className="card border-red-200 bg-red-50 text-red-700">{error}</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-2xl font-bold text-mittal-blue">
          Inventario de Dispositivos
        </h2>
        <div className="flex gap-2">
          <button
            onClick={() => setFilter("all")}
            className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
              filter === "all"
                ? "bg-mittal-blue text-white"
                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
            }`}
          >
            Todos
          </button>
          <button
            onClick={() => setFilter("non-compliant")}
            className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
              filter === "non-compliant"
                ? "bg-mittal-danger text-white"
                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
            }`}
          >
            No Cumplidos
          </button>
        </div>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-left text-gray-500 uppercase text-xs">
              <th className="py-3 px-2">Hostname</th>
              <th className="py-3 px-2">Modelo</th>
              <th className="py-3 px-2">Serial</th>
              <th className="py-3 px-2">RAM</th>
              <th className="py-3 px-2">SSD</th>
              <th className="py-3 px-2">Purdue</th>
              <th className="py-3 px-2">Urgencia</th>
              <th className="py-3 px-2">Estado</th>
            </tr>
          </thead>
          <tbody>
            {devices.map((d) => (
              <tr key={d.serialNumber} className="border-b border-gray-100 hover:bg-gray-50">
                <td className="py-2 px-2 font-medium">{d.hostname}</td>
                <td className="py-2 px-2">{d.model}</td>
                <td className="py-2 px-2 font-mono text-xs">{d.serialNumber}</td>
                <td className="py-2 px-2">{d.ramSize}</td>
                <td className="py-2 px-2 text-xs">{d.ssdModel}</td>
                <td className="py-2 px-2">
                  <span className="badge-info whitespace-nowrap">
                    {PURDUE_LABELS[d.purdueLevel] || d.purdueLevel}
                  </span>
                </td>
                <td className="py-2 px-2">
                  <span
                    className={`font-bold ${
                      d.urgencyScore >= 100
                        ? "text-red-600"
                        : d.urgencyScore >= 70
                        ? "text-yellow-600"
                        : "text-green-600"
                    }`}
                  >
                    {d.urgencyScore}
                  </span>
                </td>
                <td className="py-2 px-2">
                  <span
                    className={
                      d.complianceStatus === "NON_COMPLIANT"
                        ? "badge-critical"
                        : "badge-success"
                    }
                  >
                    {d.complianceStatus === "NON_COMPLIANT"
                      ? "No Cumple"
                      : "Cumple"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
