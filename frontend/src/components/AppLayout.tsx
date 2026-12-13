import { NavLink, Outlet } from "react-router-dom";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  [
    "px-3 py-2 text-sm font-medium rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clinic",
    isActive ? "bg-clinic text-white" : "text-ink hover:bg-line/60",
  ].join(" ");

export default function AppLayout() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-6 px-4 py-3">
          <span className="text-base font-semibold text-clinic-dark">Healthcare ERP</span>
          <nav className="flex gap-1" aria-label="Main">
            <NavLink to="/" end className={linkClass}>Dashboard</NavLink>
            <NavLink to="/patients" className={linkClass}>Patients</NavLink>
            <NavLink to="/appointments">Appointments</NavLink>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
