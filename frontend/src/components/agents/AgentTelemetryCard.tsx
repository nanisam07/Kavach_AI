import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { CheckCircle2, Clock, Loader2, MinusCircle, XCircle } from "lucide-react";
import type { AgentUiState } from "./AgentCard";

export interface TelemetryAgentConfig {
  number: string;
  key: string;
  name: string;
  shortDesc: string;
  capabilities: string[];
  icon: LucideIcon;
  accent: "violet" | "cyan" | "blue" | "amber" | "emerald";
}

interface AgentTelemetryCardProps {
  agent: TelemetryAgentConfig;
  state: AgentUiState;
  errorDetail?: string | null;
  availabilityLabel?: string;
}

const STATE_STYLES: Record<AgentUiState, { badge: string; icon: LucideIcon }> = {
  Waiting: {
    badge: "border-slate-200 bg-slate-50 text-[#667085]",
    icon: Clock,
  },
  Running: {
    badge: "border-[#DFD8FF] bg-[#F1EEFF] text-[#635BFF]",
    icon: Loader2,
  },
  Completed: {
    badge: "border-emerald-200 bg-emerald-50 text-emerald-700",
    icon: CheckCircle2,
  },
  Failed: {
    badge: "border-red-200 bg-red-50 text-red-700",
    icon: XCircle,
  },
  Skipped: {
    badge: "border-amber-200 bg-amber-50 text-amber-700",
    icon: MinusCircle,
  },
};

const ACCENT_STYLES: Record<TelemetryAgentConfig["accent"], string> = {
  violet: "border-[#DFD8FF] bg-[#F1EEFF] text-[#635BFF]",
  cyan: "border-[#CFE0FF] bg-[#EAF2FF] text-[#3B82F6]",
  blue: "border-[#CFE0FF] bg-[#EAF2FF] text-[#2563EB]",
  amber: "border-amber-200 bg-amber-50 text-amber-700",
  emerald: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

export function AgentTelemetryCard({
  agent,
  state,
  errorDetail,
  availabilityLabel,
}: AgentTelemetryCardProps) {
  const Icon = agent.icon;
  const stateMeta = STATE_STYLES[state];
  const StateIcon = stateMeta.icon;
  const isRunning = state === "Running";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2 }}
      className={`saas-card relative overflow-hidden rounded-2xl p-4 transition-all ${
        isRunning
          ? "border-[#635BFF]/45 ring-2 ring-[#635BFF]/10"
          : state === "Failed"
          ? "border-red-200"
          : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${ACCENT_STYLES[agent.accent]}`}
          >
            <Icon className="h-4 w-4" />
          </div>
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#667085]">
              AGENT {agent.number}
            </p>
            <h3 className="font-display text-sm font-bold text-[#172033]">{agent.name}</h3>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${stateMeta.badge}`}
        >
          <StateIcon className={`h-3 w-3 ${isRunning ? "animate-spin" : ""}`} />
          {availabilityLabel ?? state}
        </span>
      </div>

      <p className="mt-2.5 text-xs leading-relaxed text-[#667085]">{agent.shortDesc}</p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {agent.capabilities.map((cap) => (
          <span
            key={cap}
            className="rounded-md border border-[#E8EAF0] bg-[#F9FAFD] px-2 py-0.5 text-[10px] font-medium text-[#667085]"
          >
            {cap}
          </span>
        ))}
      </div>

      {errorDetail && (
        <p className="mt-2.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] text-red-700">
          {errorDetail}
        </p>
      )}
    </motion.div>
  );
}
