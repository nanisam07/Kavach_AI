import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowUpDown,
  ExternalLink,
  History,
  Info,
  Search,
  Trash2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { pageTransitionVariants } from "../animations/variants";
import { Badge } from "../components/common/Badge";
import { EmptyState } from "../components/common/EmptyState";
import { RiskIndicator } from "../components/common/RiskIndicator";
import { useInvestigationStore } from "../hooks/useInvestigationStore";
import type { ThreatRiskLevel } from "../types/api";
import { formatTimestamp } from "../utils/formatters";

const RISK_FILTERS: Array<"ALL" | ThreatRiskLevel> = [
  "ALL",
  "HIGH RISK",
  "MEDIUM RISK",
  "LOW RISK",
  "INSUFFICIENT EVIDENCE",
];

export function HistoryPage() {
  const navigate = useNavigate();
  const {
    health,
    sessionHistory,
    selectInvestigation,
    deleteSessionRecord,
    clearSessionHistory,
  } = useInvestigationStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [riskFilter, setRiskFilter] = useState<"ALL" | ThreatRiskLevel>("ALL");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sessionHistory
      .filter((item) => {
        if (riskFilter !== "ALL" && item.result.threat_assessment?.risk_level !== riskFilter) {
          return false;
        }
        if (q && !item.result.original_message.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const tA = new Date(a.createdAt).getTime();
        const tB = new Date(b.createdAt).getTime();
        return sortOrder === "newest" ? tB - tA : tA - tB;
      });
  }, [sessionHistory, searchQuery, riskFilter, sortOrder]);

  return (
    <motion.div
      variants={pageTransitionVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="space-y-6"
    >
      <div className="saas-card rounded-2xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-xl font-extrabold text-[#172033]">
                Investigation History
              </h1>
              <Badge className="border-amber-200 bg-amber-50 text-amber-800">
                Session Only (In-Memory)
              </Badge>
            </div>
            <p className="mt-1 text-sm text-[#667085]">
              Review investigations conducted during this active browser session.
            </p>
          </div>

          {sessionHistory.length > 0 && (
            <button
              type="button"
              onClick={clearSessionHistory}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Session History
            </button>
          )}
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#CFE0FF] bg-[#EAF2FF] px-4 py-3 text-xs text-[#172033]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#3B82F6]" />
          <span>
            {health?.persistent_history
              ? "Persistent investigation history is enabled on the backend."
              : "Persistent database history is not implemented on the backend yet. Records below are kept strictly in browser memory for your current session and clear on page reload."}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#8A94A6]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search analyzed messages..."
              className="w-full rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] py-2 pl-9 pr-3 text-xs text-[#172033] placeholder:text-[#8A94A6] focus:border-[#635BFF] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by risk level"
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value as "ALL" | ThreatRiskLevel)}
            className="rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] px-3 py-2 text-xs text-[#172033] focus:border-[#635BFF] focus:bg-white focus:outline-none"
          >
            {RISK_FILTERS.map((opt) => (
              <option key={opt} value={opt}>
                Risk Filter: {opt}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setSortOrder((prev) => (prev === "newest" ? "oldest" : "newest"))}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] px-3 py-2 text-xs font-semibold text-[#172033] transition hover:border-slate-300 hover:bg-white"
          >
            <ArrowUpDown className="h-3.5 w-3.5 text-[#635BFF]" />
            Sort: {sortOrder === "newest" ? "Newest First" : "Oldest First"}
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={History}
          title={
            sessionHistory.length === 0
              ? "No Session Investigations Yet"
              : "No Matching Session Records"
          }
          description={
            sessionHistory.length === 0
              ? "Run an investigation from the New Investigation page to inspect its report here during this session."
              : "Try clearing your search query or selecting a different risk filter."
          }
          action={
            sessionHistory.length === 0 ? (
              <button
                type="button"
                onClick={() => navigate("/investigate")}
                className="rounded-xl bg-[#635BFF] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#5249F5]"
              >
                Start New Investigation
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="saas-card flex flex-col justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <RiskIndicator riskLevel={item.result.threat_assessment?.risk_level} compact />
                  <Badge className="border-[#E8EAF0] bg-[#F9FAFD] text-[#667085]">
                    {item.sourceType === "screenshot" ? "Screenshot OCR" : "Pasted Text"}
                  </Badge>
                  <span className="font-mono text-[11px] text-[#667085]">
                    {formatTimestamp(item.createdAt)}
                  </span>
                </div>
                <p className="truncate text-sm font-semibold text-[#172033]">
                  {item.result.original_message}
                </p>
                {item.result.threat_assessment?.summary && (
                  <p className="line-clamp-1 text-xs text-[#667085]">
                    {item.result.threat_assessment.summary}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    selectInvestigation(item.id);
                    navigate("/investigate");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD8FF] bg-[#F1EEFF] px-3 py-1.5 text-xs font-semibold text-[#635BFF] transition hover:bg-[#E7E1FF]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open Report
                </button>
                <button
                  type="button"
                  aria-label="Delete session record"
                  onClick={() => deleteSessionRecord(item.id)}
                  className="rounded-xl border border-[#E8EAF0] bg-white p-1.5 text-[#667085] transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
