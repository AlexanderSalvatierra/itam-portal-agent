import { useEffect, useState } from "react";
import { api } from "../hooks/api";
import { Device } from "../types";

export default function DashboardPage() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [nonCompliantCount, setNonCompliantCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const [allRes, ncRes] = await Promise.all([
          api.get<{ devices: Device[] }>("/xensam/devices"),
          api.get<{ count: number }>("/xensam/devices/non-compliant"),
        ]);
        setDevices(allRes.devices);
        setNonCompliantCount(ncRes.count);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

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

  const critical = devices.filter((d) => d.urgencyScore >= 100).length;
  const compliant = devices.length - nonCompliantCount;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-mittal-blue">Dashboard</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Dispositivos" value={devices.length} color="blue" />
        <StatCard label="No Cumplidos" value={nonCompliantCount} color="red" />
        <StatCard label="Críticos (score &ge;100)" value={critical} color="yellow" />
        <StatCard label="Cumplidos" value={compliant} color="green" />
      </div>

      <div className="card">
        <h3 className="text-lg font-semibold mb-3">Dispositivos por Nivel Purdue</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {[0, 1, 2, 3, 4, 5].map((level) => {
            const count = devices.filter(
              (d) => d.purdueLevel === `LEVEL_${level}`
            ).length;
            return (
              <div
                key={level}
                className="text-center p-3 rounded-md bg-gray-50 border border-gray-200"
              >
                <div className="text-2xl font-bold text-mittal-blue">{count}</div>
                <div className="text-xs text-gray-500 mt-1">Nivel {level}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: "blue" | "red" | "yellow" | "green";
}) {
  const colors = {
    blue: "border-l-4 border-mittal-blue",
    red: "border-l-4 border-mittal-danger",
    yellow: "border-l-4 border-mittal-warning",
    green: "border-l-4 border-mittal-success",
  };

  return (
    <div className={`card ${colors[color]}`}>
      <div className="text-3xl font-bold text-gray-800">{value}</div>
      <div className="text-sm text-gray-500 mt-1">{label}</div>
    </div>
  );
}
