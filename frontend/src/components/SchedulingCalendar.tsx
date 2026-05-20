import { useState } from "react";
import { SchedulingSlot, UserData } from "../types";
import { format, addDays, startOfWeek, isSameDay } from "date-fns";
import { es } from "date-fns/locale";

interface Props {
  sessions: SchedulingSlot[];
  users: UserData[];
  onSchedule: (slot: {
    userId: string;
    scheduledDate: string;
    durationMin: number;
    notes: string;
  }) => Promise<void>;
}

export default function SchedulingCalendar({
  sessions,
  users,
  onSchedule,
}: Props) {
  const today = new Date();
  const weekStart = startOfWeek(today, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const [selectedUser, setSelectedUser] = useState<string>("");
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [duration, setDuration] = useState(60);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser || !selectedDate) return;

    setSubmitting(true);
    setMessage(null);

    try {
      await onSchedule({
        userId: selectedUser,
        scheduledDate: selectedDate,
        durationMin: duration,
        notes,
      });
      setMessage("Sesión agendada exitosamente");
      setSelectedUser("");
      setSelectedDate("");
      setNotes("");
    } catch {
      setMessage("Error al agendar la sesión");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 card">
        <h3 className="text-lg font-semibold mb-4">
          Semana del {format(weekStart, "dd/MM/yyyy")}
        </h3>

        <div className="grid grid-cols-7 gap-1">
          {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => (
            <div
              key={d}
              className="text-center text-xs font-semibold text-gray-500 py-1"
            >
              {d}
            </div>
          ))}

          {weekDays.map((day) => {
            const daySessions = sessions.filter((s) =>
              isSameDay(new Date(s.scheduledDate), day)
            );
            const isToday = isSameDay(day, today);

            return (
              <div
                key={day.toISOString()}
                onClick={() => setSelectedDate(day.toISOString())}
                className={`min-h-[80px] border rounded p-1 cursor-pointer transition-colors text-xs ${
                  selectedDate && isSameDay(new Date(selectedDate), day)
                    ? "border-mittal-accent bg-blue-50 ring-1 ring-mittal-accent"
                    : isToday
                    ? "border-mittal-blue bg-blue-50/50"
                    : "border-gray-200 hover:border-gray-300"
                }`}
              >
                <div className="font-medium mb-1">{format(day, "d")}</div>
                {daySessions.map((s) => (
                  <div
                    key={s.id}
                    className="bg-mittal-accent text-white rounded px-1 py-0.5 mb-0.5 truncate"
                    title={s.user.displayName}
                  >
                    {s.user.displayName}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>

      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Agendar Sesión</h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Usuario
            </label>
            <select
              className="input-field"
              value={selectedUser}
              onChange={(e) => setSelectedUser(e.target.value)}
              required
            >
              <option value="">Seleccionar...</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.displayName} ({u.department}) — {u.assets.length} equipo(s)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Fecha seleccionada
            </label>
            <input
              type="text"
              className="input-field"
              value={
                selectedDate
                  ? format(new Date(selectedDate), "EEEE dd/MM/yyyy", {
                      locale: es,
                    })
                  : "Click en un día del calendario"
              }
              readOnly
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Duración (min)
            </label>
            <select
              className="input-field"
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
            >
              <option value={30}>30 min</option>
              <option value={60}>60 min</option>
              <option value={90}>90 min</option>
              <option value={120}>120 min</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Notas
            </label>
            <textarea
              className="input-field"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Observaciones..."
            />
          </div>

          {message && (
            <div
              className={`text-sm p-2 rounded ${
                message.includes("Error")
                  ? "bg-red-50 text-red-700"
                  : "bg-green-50 text-green-700"
              }`}
            >
              {message}
            </div>
          )}

          <button
            type="submit"
            className="btn-primary w-full"
            disabled={!selectedUser || !selectedDate || submitting}
          >
            {submitting ? "Agendando..." : "Agendar Sesión"}
          </button>
        </form>
      </div>
    </div>
  );
}
