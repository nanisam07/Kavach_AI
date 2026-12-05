import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Cpu,
  GraduationCap,
  History,
  LayoutDashboard,
  Radar,
  SearchCheck,
  Settings,
  Shield,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { NavLink } from "react-router-dom";
import { useInvestigationStore } from "../../hooks/useInvestigationStore";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  section: "MAIN" | "INTELLIGENCE" | "SYSTEM";
}

export const NAV_ITEMS: NavItem[] = [
  { to: "/", label: "Overview", icon: LayoutDashboard, section: "MAIN" },
  { to: "/investigate", label: "New Investigation", icon: SearchCheck, section: "MAIN" },
  { to: "/history", label: "Investigation History", icon: History, section: "MAIN" },
  {
    to: "/agent-intelligence",
    label: "How Five Agents Work",
    icon: Cpu,
    section: "INTELLIGENCE",
  },
  { to: "/intelligence", label: "Threat Intelligence", icon: Radar, section: "INTELLIGENCE" },
  {
    to: "/cognitive",
    label: "Cognitive Protection",
    icon: GraduationCap,
    section: "INTELLIGENCE",
  },
  { to: "/settings", label: "Settings", icon: Settings, section: "SYSTEM" },
];

const SECTIONS: Array<NavItem["section"]> = ["MAIN", "INTELLIGENCE", "SYSTEM"];

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const { connectionState, health } = useInvestigationStore();

  const statusColor =
    connectionState === "connected"
      ? "bg-emerald-500"
      : connectionState === "checking"
      ? "bg-amber-500"
      : "bg-red-500";

  const statusText =
    connectionState === "connected"
      ? "Backend Online"
      : connectionState === "checking"
      ? "Checking API..."
      : "Backend Offline";

  const renderNavLinks = (isCollapsed: boolean, onNavigate?: () => void) => (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5" aria-label="Primary navigation">
      {SECTIONS.map((section) => {
        const items = NAV_ITEMS.filter((item) => item.section === section);
        return (
          <div key={section} className="space-y-1">
            {!isCollapsed && (
              <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#8A94A6]">
                {section}
              </p>
            )}
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  onClick={onNavigate}
                  title={isCollapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    `group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? "text-[#635BFF]"
                        : "text-[#667085] hover:bg-[#F3F5FA] hover:text-[#172033]"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <motion.div
                          layoutId="activeNavIndicator"
                          transition={{ type: "spring", stiffness: 380, damping: 32 }}
                          className="absolute inset-0 rounded-xl border border-[#DFD8FF] bg-[#F1EEFF]"
                        />
                      )}
                      <Icon
                        className={`relative z-10 h-4 w-4 shrink-0 ${
                          isActive
                            ? "text-[#635BFF]"
                            : "text-[#667085] group-hover:text-[#172033]"
                        }`}
                      />
                      {!isCollapsed && (
                        <span className="relative z-10 truncate">{item.label}</span>
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        );
      })}
    </nav>
  );

  const renderFooter = (isCollapsed: boolean) => (
    <div className="border-t border-[#E8EAF0] p-3">
      <div
        className={`rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-3 ${
          isCollapsed ? "flex flex-col items-center gap-2" : "space-y-2"
        }`}
      >
        <div className="flex items-center gap-2" title={isCollapsed ? statusText : undefined}>
          <span className={`h-2 w-2 shrink-0 rounded-full ${statusColor}`} />
          {!isCollapsed && (
            <span className="truncate text-xs font-semibold text-[#172033]">{statusText}</span>
          )}
        </div>
        {!isCollapsed && (
          <div className="flex items-center justify-between text-[11px] text-[#667085]">
            <span className="inline-flex items-center gap-1">
              <Activity className="h-3 w-3 text-[#635BFF]" />
              {health?.agents_available ? "5/5 Agents Ready" : "Awaiting Health"}
            </span>
            <span className="font-mono text-[#8A94A6]">v{health?.version ?? "1.0.0"}</span>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 78 : 260 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="sticky top-0 hidden h-screen shrink-0 flex-col border-r border-[#E8EAF0] bg-white lg:flex"
      >
        <div className="flex h-16 items-center justify-between border-b border-[#E8EAF0] px-4">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#635BFF] text-white shadow-sm">
              <Shield className="h-4.5 w-4.5" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="font-display truncate text-sm font-extrabold tracking-tight text-[#172033]">
                  KAVACH-AI
                </p>
                <p className="truncate text-[11px] font-medium text-[#667085]">
                  Scam Intelligence
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="rounded-lg border border-[#E8EAF0] bg-[#F9FAFD] p-1.5 text-[#667085] transition hover:border-slate-300 hover:text-[#172033]"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        {renderNavLinks(collapsed)}
        {renderFooter(collapsed)}
      </motion.aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseMobile}
              className="fixed inset-0 bg-slate-900/30 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-y-0 left-0 flex w-64 flex-col border-r border-[#E8EAF0] bg-white shadow-xl"
            >
              <div className="flex h-16 items-center justify-between border-b border-[#E8EAF0] px-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#635BFF] text-white">
                    <Shield className="h-4 w-4" />
                  </div>
                  <span className="font-display text-sm font-extrabold tracking-tight text-[#172033]">
                    KAVACH-AI
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label="Close navigation menu"
                  className="rounded-lg p-1.5 text-[#667085] hover:bg-slate-100 hover:text-[#172033]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {renderNavLinks(false, onCloseMobile)}
              {renderFooter(false)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
