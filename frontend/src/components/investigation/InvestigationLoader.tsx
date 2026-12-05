import { motion } from "framer-motion";
import { Brain, Cpu, GraduationCap, Link2, Radar, ShieldAlert } from "lucide-react";
import type { TelemetryAgentConfig } from "../agents/AgentTelemetryCard";

export const TELEMETRY_AGENTS: TelemetryAgentConfig[] = [
  {
    number: "01",
    key: "psychology",
    name: "Psychological Intelligence",
    shortDesc:
      "Inspects language for Fear, Urgency, Greed, False Authority, Social Pressure, and Intimidation.",
    capabilities: ["6 Manipulation Tactics", "Exact Span Grounding", "Confidence Scoring"],
    icon: Brain,
    accent: "violet",
  },
  {
    number: "02",
    key: "intelligence",
    name: "Scam Intelligence",
    shortDesc:
      "Compares text against 24 scam templates via TF-IDF and evaluates the 4-stage kill chain.",
    capabilities: ["TF-IDF Cosine Match", "4-Stage Kill Chain", "Indicator Extraction"],
    icon: Radar,
    accent: "cyan",
  },
  {
    number: "03",
    key: "verification",
    name: "Evidence Verification",
    shortDesc:
      "Extracts URLs, domains, phone numbers, and emails for safe offline structural inspection.",
    capabilities: ["URL & Domain Parsing", "Contact Extraction", "Zero Link Visits"],
    icon: Link2,
    accent: "blue",
  },
  {
    number: "04",
    key: "threat_assessment",
    name: "Threat Assessment",
    shortDesc:
      "Synthesizes confirmed vs possible evidence across Agents 1–3 with explicit uncertainties.",
    capabilities: ["Evidence Correlation", "Uncertainty Reporting", "Risk Calibration"],
    icon: ShieldAlert,
    accent: "amber",
  },
  {
    number: "05",
    key: "cognitive_protection",
    name: "Cognitive Protection",
    shortDesc:
      "Generates a scenario-based awareness quiz grounded strictly in observed investigation evidence.",
    capabilities: ["Grounded Quiz", "Deterministic Scoring", "Practical Guidance"],
    icon: GraduationCap,
    accent: "emerald",
  },
];

export function InvestigationLoader() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="saas-card flex items-center gap-3 rounded-2xl p-5"
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1EEFF] text-[#635BFF]">
        <Cpu className="h-5 w-5" />
      </div>
      <div>
        <p className="font-display text-sm font-bold text-[#172033]">
          Coordinating five-agent intelligence analysis
        </p>
        <p className="text-xs text-[#667085]">
          Streaming real-time execution statuses from the KAVACH-AI Supervisor.
        </p>
      </div>
    </motion.div>
  );
}
