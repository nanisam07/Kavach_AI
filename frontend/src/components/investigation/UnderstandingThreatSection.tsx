import { motion } from "framer-motion";
import { CheckCircle2, HelpCircle, Info, Radar, Search } from "lucide-react";
import type { FullAnalysisResponse } from "../../types/api";
import { buildThreatNarrative } from "../../utils/investigationSummary";
import { Badge } from "../common/Badge";

export function UnderstandingThreatSection({ report }: { report: FullAnalysisResponse }) {
  const narrative = buildThreatNarrative(report);
  const topMatch = report.intelligence?.matches?.[0];
  const stages = report.kill_chain?.stages ?? [];
  const activeStages = stages.filter(
    (s) => s.status === "DETECTED" || s.status === "POSSIBLE"
  );

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="saas-card space-y-5 rounded-2xl p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E8EAF0] pb-4">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#635BFF]">
            Plain-Language Threat Explanation
          </p>
          <h2 className="font-display mt-1 text-lg font-bold text-[#172033]">
            Understanding This Threat
          </h2>
        </div>

        <Badge
          className={
            narrative.isConclusiveCategory
              ? "border-[#DFD8FF] bg-[#F1EEFF] text-[#635BFF]"
              : report.threat_assessment?.risk_level === "LOW RISK"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-slate-200 bg-slate-100 text-slate-700"
          }
        >
          <Radar className="h-3.5 w-3.5" />
          {narrative.scamTypeHeadline}
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-4">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#667085]">
            1. Identified Activity
          </p>
          <p className="mt-1.5 text-sm font-semibold text-[#172033]">
            {narrative.scamTypeHeadline}
          </p>
          {topMatch && report.intelligence?.has_meaningful_match && (
            <p className="mt-1.5 text-xs text-[#667085]">
              Top template match: {topMatch.title} (similarity{" "}
              {Math.round(topMatch.similarity_score * 100)}%, resemblance only).
            </p>
          )}
        </div>

        <div className="rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-4">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#667085]">
            2. Likely Objective
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[#172033]">
            {narrative.scammerGoal}
          </p>
        </div>

        <div className="rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-4">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#667085]">
            3. How It Typically Works
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[#172033]">
            {narrative.howItWorks}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-[#E8EAF0] bg-white p-4">
          <h3 className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Detected Evidence ({narrative.detectedEvidence.length})
          </h3>
          {narrative.detectedEvidence.length > 0 ? (
            <ul className="mt-2.5 space-y-1.5 text-xs text-[#172033]">
              {narrative.detectedEvidence.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-[#667085]">
              No confirmed manipulation or attack evidence detected.
            </p>
          )}
        </div>

        <div className="rounded-xl border border-[#E8EAF0] bg-white p-4">
          <h3 className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-700">
            <Search className="h-3.5 w-3.5" />
            Possible Indicators ({narrative.possibleIndicators.length})
          </h3>
          {narrative.possibleIndicators.length > 0 ? (
            <ul className="mt-2.5 space-y-1.5 text-xs text-[#172033]">
              {narrative.possibleIndicators.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-[#667085]">
              No ambiguous or secondary indicators flagged.
            </p>
          )}
        </div>

        <div className="rounded-xl border border-[#E8EAF0] bg-white p-4">
          <h3 className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
            <HelpCircle className="h-3.5 w-3.5 text-slate-400" />
            Unknown / Unavailable ({narrative.unknownInfo.length})
          </h3>
          {narrative.unknownInfo.length > 0 ? (
            <ul className="mt-2.5 space-y-1.5 text-xs text-[#667085]">
              {narrative.unknownInfo.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-[#667085]">All analytical checks completed cleanly.</p>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-[#CFE0FF] bg-[#EAF2FF]/65 p-4">
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#3B82F6]" />
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#172033]">
              Why the System Assigned {report.threat_assessment?.risk_level ?? "This Classification"}
            </p>
            <p className="text-xs leading-relaxed text-[#172033]">
              {narrative.classificationReasoning}
            </p>
            {activeStages.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[11px] text-[#667085]">Relevant kill-chain stages:</span>
                {activeStages.map((s) => (
                  <Badge
                    key={s.stage}
                    className={
                      s.status === "DETECTED"
                        ? "border-red-200 bg-red-50 text-red-700"
                        : "border-amber-200 bg-amber-50 text-amber-700"
                    }
                  >
                    {s.stage}: {s.status}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.section>
  );
}
