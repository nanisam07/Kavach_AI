import { motion } from "framer-motion";
import { Info, Radar, SearchCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { pageTransitionVariants } from "../animations/variants";
import { Badge } from "../components/common/Badge";
import { EmptyState } from "../components/common/EmptyState";
import { KillChain } from "../components/threat-report/KillChain";
import { useInvestigationStore } from "../hooks/useInvestigationStore";
import { getVerificationStatusStyle } from "../utils/formatters";

export function ThreatIntelligencePage() {
  const navigate = useNavigate();
  const { activeRecord } = useInvestigationStore();

  if (!activeRecord) {
    return (
      <motion.div
        variants={pageTransitionVariants}
        initial="initial"
        animate="animate"
        exit="exit"
      >
        <EmptyState
          icon={Radar}
          title="No Active Threat Intelligence Loaded"
          description="Submit a suspicious or genuine message in New Investigation to inspect TF-IDF scam similarity scores, kill-chain stages, and extracted technical indicators."
          action={
            <button
              type="button"
              onClick={() => navigate("/investigate")}
              className="inline-flex items-center gap-2 rounded-xl bg-[#635BFF] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#5249F5]"
            >
              <SearchCheck className="h-4 w-4" />
              New Investigation
            </button>
          }
        />
      </motion.div>
    );
  }

  const { intelligence, kill_chain, verification, original_message } = activeRecord.result;
  const matches = intelligence?.matches ?? [];
  const similarityChartData = matches.map((m) => ({
    name: m.id,
    category: m.category,
    scorePct: Math.round(m.similarity_score * 100),
  }));

  return (
    <motion.div
      variants={pageTransitionVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="space-y-6"
    >
      <section className="saas-card rounded-2xl p-6">
        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#635BFF]">
          Active Intelligence Focus
        </p>
        <h1 className="font-display mt-1 text-xl font-extrabold text-[#172033]">
          Scam Patterns, Kill Chain &amp; Technical Indicators
        </h1>
        <p className="mt-3 rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] px-4 py-3 text-sm text-[#172033]">
          {original_message}
        </p>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Pattern Similarity */}
        <section className="saas-card space-y-4 rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#172033]">
              Scam Pattern Similarity (TF-IDF)
            </h2>
            <span className="font-mono text-xs text-[#667085]">
              Threshold: {intelligence?.similarity_threshold ?? 0.25}
            </span>
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-[#CFE0FF] bg-[#EAF2FF] p-3 text-xs text-[#172033]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#3B82F6]" />
            <span>
              {intelligence?.disclaimer ??
                "Similarity scores reflect lexical overlap only and do not prove fraud."}
            </span>
          </div>

          {matches.length > 0 ? (
            <>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={similarityChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8EAF0" />
                    <XAxis type="number" domain={[0, 100]} stroke="#667085" fontSize={12} />
                    <YAxis type="category" dataKey="name" stroke="#667085" fontSize={12} width={85} />
                    <Tooltip
                      formatter={(val) => [`${val}%`, "Cosine Similarity"]}
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        borderColor: "#E8EAF0",
                        borderRadius: "10px",
                        fontSize: "12px",
                        color: "#172033",
                      }}
                    />
                    <Bar dataKey="scorePct" fill="#635BFF" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2.5">
                {matches.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#172033]">{m.title}</span>
                      <Badge className="border-[#CFE0FF] bg-[#EAF2FF] text-[#3B82F6]">
                        {m.category}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-[#667085]">{m.explanation}</p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-4 text-xs text-[#667085]">
              {intelligence?.summary ?? "No meaningful scam pattern match found."}
            </p>
          )}
        </section>

        {/* Kill Chain */}
        <section className="saas-card space-y-4 rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#172033]">Scam Kill Chain</h2>
            <Badge className={getVerificationStatusStyle(verification?.overall_status)}>
              Tech: {verification?.overall_status ?? "UNABLE_TO_VERIFY"}
            </Badge>
          </div>
          <KillChain stages={kill_chain?.stages ?? []} />
        </section>
      </div>
    </motion.div>
  );
}
