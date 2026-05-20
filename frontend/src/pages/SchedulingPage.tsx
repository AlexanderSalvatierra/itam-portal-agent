import { useEffect, useState } from "react";
import { api } from "../hooks/api";
import { SchedulingSlot, UserData } from "../types";
import SchedulingCalendar from "../components/SchedulingCalendar";
import BackupChecklist from "../components/BackupChecklist";

export default function SchedulingPage() {
  const [sessions, setSessions] = useState<SchedulingSlot[]>([]);
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<"calendar" | "backup">("calendar");

  useEffect(() => {
    async function load() {
      try {
        const [sessionsRes, usersRes] = await Promise.all([
          api.get<SchedulingSlot[]>("/scheduling/sessions"),
          api.get<UserData[]>("/scheduling/users/non-compliant"),
        ]);
        setSessions(sessionsRes);
        setUsers(usersRes);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load data");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleSchedule = async (slot: {
    userId: string;
    scheduledDate: string;
    durationMin: number;
    notes: string;
  }) => {
    const newSession = await api.post<SchedulingSlot>(
      "/scheduling/sessions",
      slot
    );
    setSessions((prev) => [...prev, newSession]);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin h-8 w-8 border-4 border-mittal-blue border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="card border-red-200 bg-red-50 text-red-700">{error}</div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-2xl font-bold text-mittal-blue">
          User Engagement &amp; Backup
        </h2>
        <div className="flex gap-2">
          <button
            onClick={() => setView("calendar")}
            className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
              view === "calendar"
                ? "bg-mittal-blue text-white"
                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
            }`}
          >
            Calendario
          </button>
          <button
            onClick={() => setView("backup")}
            className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
              view === "backup"
                ? "bg-mittal-blue text-white"
                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
            }`}
          >
            Backup Checklist
          </button>
        </div>
      </div>

      {view === "calendar" ? (
        <SchedulingCalendar
          sessions={sessions}
          users={users}
          onSchedule={handleSchedule}
        />
      ) : (
        <BackupChecklist />
      )}
    </div>
  );
}
