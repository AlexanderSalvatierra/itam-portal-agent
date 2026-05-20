import { Routes, Route, NavLink, Navigate } from "react-router-dom";
import DashboardPage from "./pages/DashboardPage";
import DevicesPage from "./pages/DevicesPage";
import SchedulingPage from "./pages/SchedulingPage";
import SopConsolePage from "./pages/SopConsolePage";
import SignaturePage from "./pages/SignaturePage";

const navItems = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/devices", label: "Devices" },
  { to: "/scheduling", label: "Scheduling" },
  { to: "/sop", label: "SOP Console" },
  { to: "/signature", label: "Firma / SN Sync" },
];

export default function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-mittal-blue text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <h1 className="text-xl font-bold tracking-tight">
            ITAM Orchestrator
            <span className="text-gray-300 text-sm font-normal ml-2">
              Mittal Steel Americas
            </span>
          </h1>
          <nav className="flex gap-1">
            {navItems.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "text-gray-300 hover:text-white hover:bg-white/10"
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-6">
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/devices" element={<DevicesPage />} />
          <Route path="/scheduling" element={<SchedulingPage />} />
          <Route path="/sop" element={<SopConsolePage />} />
          <Route path="/signature" element={<SignaturePage />} />
        </Routes>
      </main>

      <footer className="bg-gray-100 border-t border-gray-200 py-3 text-center text-sm text-gray-500">
        ITAM Orchestrator v1.0 &mdash; Mittal Steel Americas &mdash; Segmentaci&oacute;n Purdue
      </footer>
    </div>
  );
}
