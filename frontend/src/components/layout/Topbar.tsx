import { ChevronRight, Menu, RefreshCw, ShieldCheck, UserRound } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useInvestigationStore } from "../../hooks/useInvestigationStore";
import { NAV_ITEMS } from "./Sidebar";

interface TopbarProps {
  onOpenMobileMenu: () => void;
}

export function Topbar({ onOpenMobileMenu }: TopbarProps) {
  const location = useLocation();
  const { connectionState, health, refreshHealth } = useInvestigationStore();

  const currentNav =
    NAV_ITEMS.find((item) =>
      item.to === "/" ? location.pathname === "/" : location.pathname.startsWith(item.to)
    ) ?? NAV_ITEMS[0];

  const badgeStyle =
    connectionState === "connected"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
      : connectionState === "checking"
      ? "border-amber-200 bg-amber-50 text-amber-700"
      : "border-red-200 bg-red-50 text-red-700";

  const dotColor =
    connectionState === "connected"
      ? "bg-emerald-500"
      : connectionState === "checking"
      ? "bg-amber-500"
      : "bg-red-500";

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E8EAF0] bg-white/90 px-4 backdrop-blur-md sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="rounded-lg border border-[#E8EAF0] bg-[#F9FAFD] p-2 text-[#667085] hover:bg-slate-100 hover:text-[#172033] lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#667085]">
            <span>KAVACH-AI</span>
            <ChevronRight className="h-3 w-3 text-slate-400" />
            <span className="truncate font-semibold text-[#635BFF]">{currentNav.label}</span>
          </div>
          <h1 className="font-display truncate text-sm font-bold text-[#172033] sm:text-base">
            {currentNav.label}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        <div
          className={`hidden items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium sm:inline-flex ${badgeStyle}`}
        >
          <span className={`h-2 w-2 rounded-full ${dotColor}`} />
          <span>
            {connectionState === "connected"
              ? "API Connected"
              : connectionState === "checking"
              ? "Connecting..."
              : "API Disconnected"}
          </span>
        </div>

        <div className="hidden items-center gap-1.5 rounded-full border border-[#E8EAF0] bg-[#F9FAFD] px-3 py-1 text-xs font-medium text-[#172033] md:inline-flex">
          <ShieldCheck className="h-3.5 w-3.5 text-[#635BFF]" />
          <span>{health?.ocr_available ? "OCR Ready" : "Local Pipeline"}</span>
        </div>

        <button
          type="button"
          onClick={() => void refreshHealth()}
          title="Refresh backend connection status"
          aria-label="Refresh backend connection status"
          className="rounded-lg border border-[#E8EAF0] bg-[#F9FAFD] p-2 text-[#667085] transition hover:border-slate-300 hover:text-[#172033]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
        </button>

        <div
          title="Analyst Session Workspace"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E8EAF0] bg-[#F1EEFF] text-[#635BFF]"
        >
          <UserRound className="h-4 w-4" />
        </div>
      </div>
    </header>
  );
}
