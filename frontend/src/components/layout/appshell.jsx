import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Search,
  ScrollText,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Sun,
  Moon,
  FileText,
} from "lucide-react";
import useAuthStore from "../../store/authStore";
import useUIStore from "../../store/uiStore";
import { cn } from "../../lib/utils";

// ─── Theme hook (persisted to localStorage) ───────────────────────────────────

function useTheme() {
  const [isDark, setIsDark] = useState(
    () => (localStorage.getItem('theme') ?? 'dark') === 'dark'
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  const toggle = () => setIsDark((prev) => !prev);

  return { isDark, toggle };
}
// ─── Nav items ────────────────────────────────────────────────────────────────

const NAV = [
  { to: "/", icon: LayoutDashboard, label: "Dashboard", end: true },
  { to: "/search", icon: Search, label: "Search" },
  { to: "/audit", icon: ScrollText, label: "Audit Logs" },
];

// ─── AppShell ─────────────────────────────────────────────────────────────────

export default function AppShell({ children }) {
  const sidebarOpen = useUIStore((s) => s.sidebarOpen);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const { isDark, toggle: toggleTheme } = useTheme();

  return (
    <div className="flex h-screen bg-zinc-950 dark:bg-zinc-950 text-zinc-100 overflow-hidden">
      {/* ── Sidebar ── */}
      <aside
        className={cn(
          "flex flex-col shrink-0 border-r border-zinc-800 bg-zinc-950 transition-all duration-200",
          sidebarOpen ? "w-52" : "w-14"
        )}
      >
        {/* Wordmark */}
        <div className="flex items-center h-14 px-3 border-b border-zinc-800 shrink-0">
          <div className="w-7 h-7 bg-violet-400 rounded flex items-center justify-center shrink-0">
            <FileText size={13} className="text-zinc-950" strokeWidth={2.5} />
          </div>
          {sidebarOpen && (
            <span className="ml-2.5 font-serif text-base tracking-tight whitespace-nowrap overflow-hidden">
              AURELIA
            </span>
          )}
        </div>

        {/* Nav links */}
        <nav className="flex-1 py-3 space-y-0.5 px-1.5 overflow-hidden">
          {NAV.map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 px-2 py-2 rounded text-sm transition-colors",
                  isActive
                    ? "bg-violet-400/10 text-violet-400"
                    : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
                )
              }
            >
              <Icon size={16} className="shrink-0" />
              {sidebarOpen && (
                <span className="whitespace-nowrap font-mono text-xs tracking-wide">
                  {label}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Bottom: user + actions */}
        <div className="border-t border-zinc-800 p-2 space-y-1 shrink-0">
          <button
            onClick={toggleTheme}
            className="flex items-center gap-3 px-2 py-2 rounded w-full text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
            title="Toggle theme"
          >
            {isDark ? <Moon size={15} className="shrink-0" /> : <Sun size={15} className="shrink-0" />}
            {sidebarOpen && (
              <span className="font-mono text-xs tracking-wide">Theme</span>
            )}
          </button>

          <button
            onClick={logout}
            className="flex items-center gap-3 px-2 py-2 rounded w-full text-zinc-400 hover:text-red-400 hover:bg-red-400/10 transition-colors"
            title="Sign out"
          >
            <LogOut size={15} className="shrink-0" />
            {sidebarOpen && (
              <span className="font-mono text-xs tracking-wide">Sign out</span>
            )}
          </button>
        </div>
      </aside>

      {/* ── Main area ── */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Navbar */}
        <header className="h-14 border-b border-zinc-800 flex items-center justify-between px-4 shrink-0">
          <button
            onClick={toggleSidebar}
            className="p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
            title={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
          >
            {sidebarOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
          </button>

          {/* User badge */}
          {user && (
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-violet-400/20 border border-violet-400/30 flex items-center justify-center">
                <span className="text-violet-400 font-mono text-xs font-semibold">
                  {user.name?.[0]?.toUpperCase() ?? "U"}
                </span>
              </div>
              <span className="text-sm text-zinc-400 font-mono hidden sm:block">
                {user.name ?? user.email}
              </span>
            </div>
          )}
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto bg-zinc-950">
          {children}
        </main>
      </div>
    </div>
  );
}