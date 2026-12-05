import { useState } from "react";
import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import {
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  GraduationCap,
  Link2,
  Loader2,
  MinusCircle,
  Radar,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import type { AgentStatusMap, AgentStreamEvent } from "../../types/api";
import { AgentActivityTimeline } from "./AgentActivityTimeline";

type StripStatus = "Waiting" | "Running" | "Completed" | "Failed" | "Skipped";

interface StripAgent {
  number: string;
  key: string;
  name: string;
  activityDesc: string;
  icon: LucideIcon;
  iconBg: string;
}

const STRIP_AGENTS: StripAgent[] = [
  {
    number: "01",
    key: "psychology",
    name: "Psychological Intelligence",
    activityDesc: "Manipulation & phrasing scan",
    icon: Brain,
    iconBg: "bg-[#F1EEFF] text-[#635BFF]",
  },
  {
    number: "02",
    key: "intelligence",
    name: "Scam Intelligence",
    activityDesc: "Pattern match & kill chain",
    icon: Radar,
    iconBg: "bg-[#EAF2FF] text-[#3B82F6]",
  },
  {
    number: "03",
    key: "verification",
    name: "Evidence Verification",
    activityDesc: "URL, domain & contact check",
    icon: Link2,
    iconBg: "bg-[#EAF2FF] text-[#2563EB]",
  },
  {
    number: "04",
    key: "threat_assessment",
    name: "Threat Assessment",
    activityDesc: "Evidence-weighted synthesis",
    icon: ShieldAlert,
    iconBg: "bg-amber-50 text-amber-600",
  },
  {
    number: "05",
    key: "cognitive_protection",
    name: "Cognitive Protection",
    activityDesc: "Grounded awareness quiz",
    icon: GraduationCap,
    iconBg: "bg-emerald-50 text-emerald-600",
  },
];

const STATUS_BADGE: Record<StripStatus, { cls: string; icon: LucideIcon }> = {
  Waiting: {
    cls: "border-slate-200 bg-slate-50 text-[#667085]",
    icon: Clock,
  },
  Running: {
    cls: "border-[#DFD8FF] bg-[#F1EEFF] text-[#635BFF]",
    icon: Loader2,
  },
  Completed: {
    cls: "border-emerald-200 bg-emerald-50 text-emerald-700",
    icon: CheckCircle2,
  },
  Failed: {
    cls: "border-red-200 bg-red-50 text-red-700",
    icon: XCircle,
  },
  Skipped: {
    cls: "border-amber-200 bg-amber-50 text-amber-700",
    icon: MinusCircle,
  },
};

function resolveStatus(
  key: string,
  isRunning: boolean,
  events: AgentStreamEvent[],
  agentStatus?: AgentStatusMap
): { status: StripStatus; error: string | null } {
  if (!isRunning && agentStatus) {
    if (key === "intelligence") {
      const intel = agentStatus.intelligence;
      const kc = agentStatus.kill_chain;
      if (intel?.status === "FAILED" || kc?.status === "FAILED") {
        return { status: "FAILED" as never, error: intel?.error || kc?.error || "Failed" } as {
          status: StripStatus;
          error: string | null;
        };
      }
      if (intel?.status === "SKIPPED" && kc?.status === "SKIPPED") {
        return { status: "Skipped", error: intel.error || kc.error };
      }
      if (intel?.status === "SUCCESS" || kc?.status === "SUCCESS") {
        return { status: "Completed", error: null };
      }
    } else {
      const entry = agentStatus[key];
      if (entry?.status === "SUCCESS") return { status: "Completed", error: null };
      if (entry?.status === "FAILED") return { status: "Failed", error: entry.error };
      if (entry?.status === "SKIPPED") return { status: "Skipped", error: entry.error };
    }
  }

  const targetSteps = key === "intelligence" ? ["intelligence", "kill_chain"] : [key];
  const matching = events.filter((e) => targetSteps.includes(e.step));
  if (matching.length === 0) return { status: "Waiting", error: null };

  const latest = matching[matching.length - 1];
  if (latest.status === "RUNNING") return { status: "Running", error: null };
  if (latest.status === "FAILED") return { status: "Failed", error: latest.message };
  if (latest.status === "SKIPPED") return { status: "Skipped", error: latest.message };
  if (latest.status === "SUCCESS") return { status: "Completed", error: null };
  return { status: "Waiting", error: null };
}

interface AgentProgressStripProps {
  isRunning: boolean;
  events: AgentStreamEvent[];
  agentStatus?: AgentStatusMap;
}

export function AgentProgressStrip({
  isRunning,
  events,
  agentStatus,
}: AgentProgressStripProps) {
  const [showEvents, setShowEvents] = useState(false);

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="saas-card space-y-4 rounded-2xl p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-[#172033]">
            Five-Agent Intelligence Investigation
          </h2>
          <p className="text-xs text-[#667085]">
            {isRunning
              ? "Specialized agents are examining the submitted communication."
              : "Execution statuses reported by the KAVACH-AI Supervisor."}
          </p>
        </div>

        {events.length > 0 && (
          <button
            type="button"
            onClick={() => setShowEvents((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8EAF0] bg-[#F9FAFD] px-3 py-1.5 font-mono text-[11px] font-medium text-[#635BFF] transition hover:border-[#DFD8FF] hover:bg-[#F1EEFF]"
          >
            {showEvents ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
            Activity Log ({events.length})
          </button>
        )}
      </div>

      {/* Compact 5-Agent Pipeline Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {STRIP_AGENTS.map((agent) => {
          const Icon = agent.icon;
          const resolved = resolveStatus(agent.key, isRunning, events, agentStatus);
          const safeStatus: StripStatus =
            resolved.status in STATUS_BADGE ? resolved.status : "Failed";
          const meta = STATUS_BADGE[safeStatus];
          const StatusIcon = meta.icon;

          return (
            <motion.div
              key={agent.key}
              layout
              className={`rounded-xl border p-3.5 transition-all ${
                safeStatus === "Running"
                  ? "border-[#635BFF]/45 bg-[#F1EEFF]/45 shadow-sm"
                  : safeStatus === "Failed"
                  ? "border-red-200 bg-red-50/50"
                  : "border-[#E8EAF0] bg-[#F9FAFD]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className={`rounded-lg p-1.5 ${agent.iconBg}`}>
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-[#667085]">
                    {agent.number}
                  </span>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.cls}`}
                >
                  <StatusIcon
                    className={`h-2.5 w-2.5 ${safeStatus === "Running" ? "animate-spin" : ""}`}
                  />
                  {safeStatus}
                </span>
              </div>

              <h3 className="font-display mt-2.5 truncate text-xs font-bold text-[#172033]">
                {agent.name}
              </h3>
              <p className="mt-0.5 truncate text-[11px] text-[#667085]">
                {resolved.error ? resolved.error : agent.activityDesc}
              </p>
            </motion.div>
          );
        })}
      </div>

      {showEvents && <AgentActivityTimeline events={events} />}
    </motion.section>
  );
}
