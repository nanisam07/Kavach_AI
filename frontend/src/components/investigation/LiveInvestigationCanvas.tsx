import { motion } from "framer-motion";
import { Cpu } from "lucide-react";
import type { AgentStatusMap, AgentStreamEvent } from "../../types/api";
import type { AgentUiState } from "../agents/AgentCard";
import { AgentTelemetryCard } from "../agents/AgentTelemetryCard";
import { AgentActivityTimeline } from "./AgentActivityTimeline";
import { TELEMETRY_AGENTS } from "./InvestigationLoader";

export { TELEMETRY_AGENTS };

interface LiveInvestigationCanvasProps {
  isRunning: boolean;
  events: AgentStreamEvent[];
  agentStatus?: AgentStatusMap;
}

function resolveLiveAgentState(
  agentKey: string,
  isRunning: boolean,
  events: AgentStreamEvent[],
  agentStatus?: AgentStatusMap
): { state: AgentUiState; error: string | null } {
  if (!isRunning && agentStatus) {
    if (agentKey === "intelligence") {
      const intel = agentStatus.intelligence;
      const kc = agentStatus.kill_chain;
      if (intel?.status === "FAILED" || kc?.status === "FAILED") {
        return { state: "Failed", error: intel?.error || kc?.error || "Scam intelligence error." };
      }
      if (intel?.status === "SKIPPED" && kc?.status === "SKIPPED") {
        return { state: "Skipped", error: intel.error || kc.error };
      }
      if (intel?.status === "SUCCESS" || kc?.status === "SUCCESS") {
        return { state: "Completed", error: null };
      }
    } else {
      const entry = agentStatus[agentKey];
      if (entry?.status === "SUCCESS") return { state: "Completed", error: null };
      if (entry?.status === "FAILED") return { state: "Failed", error: entry.error };
      if (entry?.status === "SKIPPED") return { state: "Skipped", error: entry.error };
    }
  }

  const targetSteps =
    agentKey === "intelligence" ? ["intelligence", "kill_chain"] : [agentKey];
  const matching = events.filter((e) => targetSteps.includes(e.step));
  if (matching.length === 0) return { state: "Waiting", error: null };

  const latest = matching[matching.length - 1];
  if (latest.status === "RUNNING") return { state: "Running", error: null };
  if (latest.status === "FAILED") return { state: "Failed", error: latest.message };
  if (latest.status === "SKIPPED") return { state: "Skipped", error: latest.message };
  if (latest.status === "SUCCESS") return { state: "Completed", error: null };

  return { state: "Waiting", error: null };
}

export function LiveInvestigationCanvas({
  isRunning,
  events,
  agentStatus,
}: LiveInvestigationCanvasProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="saas-card space-y-5 rounded-2xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8EAF0] pb-4">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#635BFF]">
            {isRunning ? "INITIATING THREAT INVESTIGATION" : "INVESTIGATION COMPLETE"}
          </p>
          <h2 className="font-display mt-1 text-lg font-bold text-[#172033]">
            Five-Agent Command Workspace
          </h2>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-[#DFD8FF] bg-[#F1EEFF] px-3.5 py-2 text-xs font-semibold text-[#635BFF]">
          <Cpu className="h-4 w-4" />
          <span>{isRunning ? "Supervisor Active" : "All Stages Reported"}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-3">
        {TELEMETRY_AGENTS.slice(0, 3).map((agent) => {
          const { state, error } = resolveLiveAgentState(agent.key, isRunning, events, agentStatus);
          return (
            <AgentTelemetryCard
              key={agent.key}
              agent={agent}
              state={state}
              errorDetail={error}
            />
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {TELEMETRY_AGENTS.slice(3).map((agent) => {
          const { state, error } = resolveLiveAgentState(agent.key, isRunning, events, agentStatus);
          return (
            <AgentTelemetryCard
              key={agent.key}
              agent={agent}
              state={state}
              errorDetail={error}
            />
          );
        })}
      </div>

      <AgentActivityTimeline events={events} />
    </motion.section>
  );
}
