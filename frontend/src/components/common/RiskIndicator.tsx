import { motion } from "framer-motion";
import { AlertOctagon, AlertTriangle, HelpCircle, ShieldCheck } from "lucide-react";
import type { ThreatRiskLevel } from "../../types/api";
import { formatConfidencePercent, getRiskTheme } from "../../utils/formatters";

interface RiskIndicatorProps {
  riskLevel?: ThreatRiskLevel | string;
  confidence?: number;
  compact?: boolean;
}

export function RiskIndicator({ riskLevel, confidence, compact = false }: RiskIndicatorProps) {
  const theme = getRiskTheme(riskLevel);

  const Icon =
    riskLevel === "HIGH RISK"
      ? AlertOctagon
      : riskLevel === "MEDIUM RISK"
      ? AlertTriangle
      : riskLevel === "LOW RISK"
      ? ShieldCheck
      : HelpCircle;

  if (compact) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${theme.badgeClass}`}
      >
        <Icon className="h-3.5 w-3.5" />
        {theme.label}
      </span>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className={`rounded-xl border p-4 sm:p-5 ${theme.borderClass} ${theme.surfaceClass}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div
            className={`flex h-11 w-11 items-center justify-center rounded-xl border bg-white shadow-sm ${theme.borderClass} ${theme.textClass}`}
          >
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#667085]">
              Assessed Risk Classification
            </p>
            <p className={`font-display text-xl font-extrabold tracking-tight ${theme.textClass}`}>
              {theme.label}
            </p>
          </div>
        </div>

        {typeof confidence === "number" && (
          <div className="min-w-[170px] rounded-lg border border-black/5 bg-white/85 px-3.5 py-2.5">
            <div className="flex items-center justify-between gap-3 text-xs text-[#667085]">
              <span>Assessment Confidence</span>
              <span className="font-mono font-semibold tabular-nums text-[#172033]">
                {formatConfidencePercent(confidence)}
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <motion.div
                initial={{ width: 0 }}
                animate={{
                  width: `${Math.round(Math.max(0, Math.min(1, confidence)) * 100)}%`,
                }}
                transition={{ duration: 0.45, ease: "easeOut" }}
                className="h-full rounded-full"
                style={{ backgroundColor: theme.barColor }}
              />
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
