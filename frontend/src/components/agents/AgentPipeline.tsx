import { Brain, Cpu, GraduationCap, Link2, Radar, ShieldAlert } from "lucide-react";
import type { AgentStatusMap, AgentStepStatus } from "../../types/api";
import { AgentCard, type AgentMetadata, type AgentUiState } from "./AgentCard";

export const KAVACH_AGENTS: AgentMetadata[] = [
  {
    number: "01",
    key: "psychology",
    name: "Psychological Intelligence",
    description:
      "Detects fear, urgency, greed, false authority, social pressure, and intimidation.",
    icon: Brain,
    accent: "violet",
  },
  {
    number: "02",
    key: "intelligence",
    name: "Scam Intelligence",
    description:
      "Identifies similar known scam templates and maps evidence across the 4-stage kill chain.",
    icon: Radar,
    accent: "blue",
  },
  {
    number: "03",
    key: "verification",
    name: "Evidence Verification",
    description:
      "Extracts URLs, domains, phone numbers, and emails for safe offline structural checks.",
    icon: Link2,
    accent: "blue",
  },
  {
    number: "04",
    key: "threat_assessment",
    name: "Threat Assessment",
    description:
      "Combines evidence from Agents 1–3 with uncertainty awareness to determine overall risk.",
    icon: ShieldAlert,
    accent: "violet",
  },
  {
    number: "05",
    key: "cognitive_protection",
    name: "Cognitive Protection",
    description:
      "Creates an awareness challenge grounded in actual findings to strengthen user defenses.",
    icon: GraduationCap,
    accent: "cyan",
  },
];

interface AgentPipelineProps {
  isRunning?: boolean;
  agentStatus?: AgentStatusMap;
}

function mapStepToUiState(
  agentKey: string,
  isRunning: boolean,
  agentStatus?: AgentStatusMap
): { state: AgentUiState; error: string | null } {
  if (isRunning) return { state: "Running", error: null };
  if (!agentStatus) return { state: "Waiting", error: null };

  if (agentKey === "intelligence") {
    const intel: AgentStepStatus | undefined = agentStatus.intelligence;
    const kc: AgentStepStatus | undefined = agentStatus.kill_chain;
    if (intel?.status === "FAILED" || kc?.status === "FAILED") {
      return {
        state: "Failed",
        error: intel?.error || kc?.error || "Scam intelligence step failed.",
      };
    }
    if (intel?.status === "SKIPPED" && kc?.status === "SKIPPED") {
      return { state: "Skipped", error: intel.error || kc.error };
    }
    if (intel?.status === "SUCCESS" || kc?.status === "SUCCESS") {
      return { state: "Completed", error: null };
    }
    return { state: "Waiting", error: null };
  }

  const entry = agentStatus[agentKey];
  if (!entry) return { state: "Waiting", error: null };
  if (entry.status === "SUCCESS") return { state: "Completed", error: null };
  if (entry.status === "FAILED") return { state: "Failed", error: entry.error };
  if (entry.status === "SKIPPED") return { state: "Skipped", error: entry.error };
  return { state: "Waiting", error: null };
}

export function AgentPipeline({ isRunning = false, agentStatus }: AgentPipelineProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs text-[#172033]">
          <Cpu className="h-4 w-4 text-[#635BFF]" />
          <span className="font-semibold">Supervisor Pipeline</span>
          <span className="text-slate-300">|</span>
          <span className="text-[#667085]">
            {isRunning
              ? "Coordinating intelligence analysis across all five agents..."
              : agentStatus
              ? "Execution states reported directly by the KAVACH-AI backend."
              : "Idle — awaiting message submission."}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
        {KAVACH_AGENTS.slice(0, 3).map((agent) => {
          const { state, error } = mapStepToUiState(agent.key, isRunning, agentStatus);
          return <AgentCard key={agent.key} agent={agent} state={state} errorDetail={error} />;
        })}
      </div>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {KAVACH_AGENTS.slice(3).map((agent) => {
          const { state, error } = mapStepToUiState(agent.key, isRunning, agentStatus);
          return <AgentCard key={agent.key} agent={agent} state={state} errorDetail={error} />;
        })}
      </div>
    </div>
  );
}
