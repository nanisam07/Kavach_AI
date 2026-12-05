import { motion } from "framer-motion";
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  Clock,
  Database,
  ExternalLink,
  Radar,
  ScanText,
  SearchCheck,
  ShieldCheck,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { pageTransitionVariants, staggerContainerVariants } from "../animations/variants";
import { AgentTelemetryCard } from "../components/agents/AgentTelemetryCard";
import { EmptyState } from "../components/common/EmptyState";
import { RiskIndicator } from "../components/common/RiskIndicator";
import { HeroNetworkVisual } from "../components/dashboard/HeroNetworkVisual";
import { StatCard } from "../components/dashboard/StatCard";
import { WorkflowTimeline } from "../components/dashboard/WorkflowTimeline";
import { TELEMETRY_AGENTS } from "../components/investigation/InvestigationLoader";
import { useInvestigationStore } from "../hooks/useInvestigationStore";
import { formatTimestamp } from "../utils/formatters";

export function OverviewPage() {
  const navigate = useNavigate();
  const { health, connectionState, sessionHistory, selectInvestigation } =
    useInvestigationStore();

  const totalCount = sessionHistory.length;
  const highCount = sessionHistory.filter(
    (r) => r.result.threat_assessment?.risk_level === "HIGH RISK"
  ).length;
  const mediumCount = sessionHistory.filter(
    (r) => r.result.threat_assessment?.risk_level === "MEDIUM RISK"
  ).length;
  const lowCount = sessionHistory.filter(
    (r) => r.result.threat_assessment?.risk_level === "LOW RISK"
  ).length;

  const chartData = [
    { name: "High Risk", count: highCount, color: "#DC2626" },
    { name: "Medium Risk", count: mediumCount, color: "#D97706" },
    { name: "Low Risk", count: lowCount, color: "#059669" },
    {
      name: "Insufficient",
      count: sessionHistory.filter(
        (r) => r.result.threat_assessment?.risk_level === "INSUFFICIENT EVIDENCE"
      ).length,
      color: "#64748B",
    },
  ];

  const agentAvailabilityLabel =
    connectionState === "connected"
      ? `${health?.agents?.length ?? 5}/5 Ready`
      : connectionState === "checking"
      ? "Checking..."
      : "Offline";

  const recentInvestigations = sessionHistory.slice(0, 4);

  return (
    <motion.div
      variants={pageTransitionVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="space-y-8"
    >
      {/* Welcome Hero */}
      <section className="saas-card rounded-2xl p-6 sm:p-8">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#DFD8FF] bg-[#F1EEFF] px-3 py-1 text-xs font-semibold text-[#635BFF]">
              <Activity className="h-3.5 w-3.5" />
              KAVACH-AI &bull; Agentic Scam Intelligence
            </div>

            <div className="space-y-2.5">
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#172033] sm:text-3xl">
                Think Before You Trust.
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-[#667085] sm:text-base">
                KAVACH-AI investigates suspicious messages and screenshots through five specialized
                AI agents—uncovering psychological manipulation, scam patterns, and technical
                risks before turning every case into an awareness lesson.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate("/investigate")}
                className="inline-flex items-center gap-2 rounded-xl bg-[#635BFF] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#5249F5]"
              >
                <SearchCheck className="h-4 w-4" />
                New Investigation
              </button>
              <button
                type="button"
                onClick={() => navigate("/agent-intelligence")}
                className="inline-flex items-center gap-2 rounded-xl border border-[#E8EAF0] bg-white px-4 py-2.5 text-sm font-semibold text-[#172033] transition hover:border-[#DFD8FF] hover:bg-[#F1EEFF]/50 hover:text-[#635BFF]"
              >
                <Radar className="h-4 w-4 text-[#635BFF]" />
                How Five Agents Work
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <HeroNetworkVisual />
          </div>
        </div>
      </section>

      {/* Live System Overview */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#172033]">System Overview</h2>
          <p className="text-xs text-[#667085]">
            {health?.persistent_history
              ? "Live backend diagnostics and persistent investigation statistics."
              : "Live backend diagnostics combined with current session investigation metrics."}
          </p>
        </div>

        <motion.div
          variants={staggerContainerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5"
        >
          <StatCard
            label="Agents Ready"
            value={agentAvailabilityLabel}
            sublabel={connectionState === "connected" ? "FastAPI connected" : "Check backend"}
            icon={Activity}
          />
          <StatCard
            label="OCR Engine"
            value={health ? (health.ocr_available ? "Available" : "Offline") : "Checking"}
            sublabel="In-memory RapidOCR"
            icon={ScanText}
            accentClass="text-[#3B82F6] border-[#CFE0FF] bg-[#EAF2FF]"
          />
          <StatCard
            label="Investigations"
            value={totalCount}
            sublabel="Current session"
            icon={Database}
            accentClass="text-[#3B82F6] border-[#CFE0FF] bg-[#EAF2FF]"
          />
          <StatCard
            label="High Risk"
            value={highCount}
            sublabel="Confirmed threat signals"
            icon={AlertOctagon}
            accentClass="text-red-700 border-red-200 bg-red-50"
          />
          <StatCard
            label="Medium / Low"
            value={`${mediumCount} / ${lowCount}`}
            sublabel="Session breakdown"
            icon={mediumCount > 0 ? AlertTriangle : ShieldCheck}
            accentClass="text-emerald-700 border-emerald-200 bg-emerald-50"
          />
        </motion.div>

        {totalCount > 0 ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Risk Distribution (only when real data exists) */}
            <div className="saas-card rounded-2xl p-5 lg:col-span-6">
              <h3 className="font-display text-sm font-bold text-[#172033]">
                Session Risk Distribution
              </h3>
              <p className="mt-0.5 text-xs text-[#667085]">
                Calculated from actual investigations run in this session.
              </p>
              <div className="mt-4 h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8EAF0" />
                    <XAxis dataKey="name" stroke="#667085" fontSize={12} />
                    <YAxis allowDecimals={false} stroke="#667085" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        borderColor: "#E8EAF0",
                        borderRadius: "10px",
                        fontSize: "12px",
                        color: "#172033",
                      }}
                    />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                      {chartData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Recent Investigations & Activity (only when real data exists) */}
            <div className="saas-card rounded-2xl p-5 lg:col-span-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#172033]">
                    Recent Investigations
                  </h3>
                  <p className="mt-0.5 text-xs text-[#667085]">
                    Latest messages analyzed during this session.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/history")}
                  className="text-xs font-semibold text-[#635BFF] hover:underline"
                >
                  View all
                </button>
              </div>

              <div className="mt-4 space-y-2.5">
                {recentInvestigations.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <RiskIndicator
                          riskLevel={item.result.threat_assessment?.risk_level}
                          compact
                        />
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#667085]">
                          <Clock className="h-3 w-3" />
                          {formatTimestamp(item.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs font-medium text-[#172033]">
                        {item.result.original_message}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        selectInvestigation(item.id);
                        navigate("/investigate");
                      }}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#E8EAF0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#635BFF] hover:border-[#DFD8FF] hover:bg-[#F1EEFF]"
                    >
                      Open
                      <ExternalLink className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <EmptyState
            icon={SearchCheck}
            title="No Investigations Run Yet"
            description="Persistent history is not enabled on the backend, so no artificial charts or statistics are shown. Start a new investigation to see real threat metrics and recent activity."
            action={
              <button
                type="button"
                onClick={() => navigate("/investigate")}
                className="inline-flex items-center gap-2 rounded-xl bg-[#635BFF] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#5249F5]"
              >
                <SearchCheck className="h-4 w-4" />
                Start New Investigation
              </button>
            }
          />
        )}
      </section>

      {/* Five AI Agents Overview */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[#172033]">
              Overview of the Five AI Agents
            </h2>
            <p className="text-xs text-[#667085]">
              Supervised multi-stage architecture combining psychological, pattern, and technical
              evidence.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/agent-intelligence")}
            className="text-xs font-semibold text-[#635BFF] hover:underline"
          >
            Explore detailed architecture &rarr;
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {TELEMETRY_AGENTS.slice(0, 3).map((agent) => (
            <AgentTelemetryCard
              key={agent.key}
              agent={agent}
              state={connectionState === "connected" ? "Completed" : "Waiting"}
              availabilityLabel={connectionState === "connected" ? "Ready" : "Offline"}
            />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {TELEMETRY_AGENTS.slice(3).map((agent) => (
            <AgentTelemetryCard
              key={agent.key}
              agent={agent}
              state={connectionState === "connected" ? "Completed" : "Waiting"}
              availabilityLabel={connectionState === "connected" ? "Ready" : "Offline"}
            />
          ))}
        </div>
      </section>

      {/* Workflow */}
      <section className="space-y-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#172033]">How KAVACH Works</h2>
          <p className="text-xs text-[#667085]">
            Five clear stages from message submission to cognitive awareness training.
          </p>
        </div>
        <WorkflowTimeline />
      </section>
    </motion.div>
  );
}
