import { useState } from "react";
import { motion } from "framer-motion";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { ManipulationSpan } from "../../types/api";
import { formatConfidencePercent } from "../../utils/formatters";
import { Badge } from "../common/Badge";

const CATEGORY_STYLE: Record<string, string> = {
  Fear: "border-red-200 bg-red-50 text-red-700",
  Urgency: "border-amber-200 bg-amber-50 text-amber-700",
  Greed: "border-emerald-200 bg-emerald-50 text-emerald-700",
  "False Authority": "border-[#DFD8FF] bg-[#F1EEFF] text-[#635BFF]",
  "Social Pressure": "border-[#CFE0FF] bg-[#EAF2FF] text-[#3B82F6]",
  Intimidation: "border-rose-200 bg-rose-50 text-rose-700",
};

export function EvidenceCard({ span }: { span: ManipulationSpan }) {
  const [expanded, setExpanded] = useState(true);
  const catStyle =
    CATEGORY_STYLE[span.category] ?? "border-slate-200 bg-slate-100 text-slate-700";
  const pct = Math.round(Math.max(0, Math.min(1, span.confidence ?? 0)) * 100);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge className={catStyle}>{span.category}</Badge>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs tabular-nums text-[#667085]">
            {formatConfidencePercent(span.confidence)}
          </span>
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-label={expanded ? "Collapse tactic explanation" : "Expand tactic explanation"}
            className="rounded-md border border-[#E8EAF0] bg-white p-1 text-[#667085] transition hover:border-slate-300 hover:text-[#172033]"
          >
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      <p className="mt-2.5 rounded-lg border border-[#E8EAF0] bg-white px-3 py-2 font-mono text-xs font-medium text-[#172033]">
        &ldquo;{span.text}&rdquo;
      </p>

      {expanded && (
        <p className="mt-2.5 text-xs leading-relaxed text-[#667085]">{span.explanation}</p>
      )}

      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className="h-full rounded-full bg-[#635BFF]"
          style={{ width: `${pct}%` }}
        />
      </div>
    </motion.div>
  );
}
