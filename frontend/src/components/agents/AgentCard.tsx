import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { CheckCircle2, Clock, Loader2, MinusCircle, XCircle } from "lucide-react";

export type AgentUiState = "Waiting" | "Running" | "Completed" | "Failed" | "Skipped";

export interface AgentMetadata {
  number: string;
  key: string;
  name: string;
  description: string;
  icon: LucideIcon;
  accent: "cyan" | "blue" | "violet";
}

interface AgentCardProps {
  agent: AgentMetadata;
  state: AgentUiState;
  errorDetail?: string | null;
}

const STATE_BADGES: Record<AgentUiState, { style: string; icon: LucideIcon }> = {
  Waiting: {
    style: "border-slate-200 bg-slate-50 text-[#667085]",
    icon: Clock,
  },
  Running: {
    style: "border-[#DFD8FF] bg-[#F1EEFF] text-[#635BFF]",
    icon: Loader2,
  },
  Completed: {
    style: "border-emerald-200 bg-emerald-50 text-emerald-700",
    icon: CheckCircle2,
  },
  Failed: {
    style: "border-red-200 bg-red-50 text-red-700",
    icon: XCircle,
  },
  Skipped: {
    style: "border-amber-200 bg-amber-50 text-amber-700",
    icon: MinusCircle,
  },
};

export function AgentCard({ agent, state, errorDetail }: AgentCardProps) {
  const Icon = agent.icon;
  const badge = STATE_BADGES[state];
  const StateIcon = badge.icon;

  const accentStyle =
    agent.accent === "violet"
      ? "border-[#DFD8FF] bg-[#F1EEFF] text-[#635BFF]"
      : "border-[#CFE0FF] bg-[#EAF2FF] text-[#3B82F6]";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={`saas-card flex flex-col justify-between rounded-2xl p-4 ${
        state === "Running" ? "border-[#635BFF]/40" : ""
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${accentStyle}`}
            >
              <Icon className="h-4 w-4" />
            </div>
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
                Agent {agent.number}
              </p>
              <h3 className="font-display text-sm font-bold text-[#172033]">{agent.name}</h3>
            </div>
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${badge.style}`}
          >
            <StateIcon className={`h-3 w-3 ${state === "Running" ? "animate-spin" : ""}`} />
            {state}
          </span>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-[#667085]">{agent.description}</p>
      </div>

      {errorDetail && (
        <p className="mt-2.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] text-red-700">
          {errorDetail}
        </p>
      )}
    </motion.div>
  );
}
