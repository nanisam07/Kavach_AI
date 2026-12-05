import { motion } from "framer-motion";
import { Award, GraduationCap, SearchCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { pageTransitionVariants } from "../animations/variants";
import { EmptyState } from "../components/common/EmptyState";
import { RiskIndicator } from "../components/common/RiskIndicator";
import { QuizCard } from "../components/quiz/QuizCard";
import { useInvestigationStore } from "../hooks/useInvestigationStore";

export function CognitiveProtectionPage() {
  const navigate = useNavigate();
  const { activeRecord, sessionHistory, attachQuizResult } = useInvestigationStore();

  const answeredQuizzes = sessionHistory.filter((item) => Boolean(item.quizValidation));
  const totalScore = answeredQuizzes.reduce(
    (sum, item) => sum + (item.quizValidation?.score ?? 0),
    0
  );
  const progressPct =
    answeredQuizzes.length > 0 ? Math.round((totalScore / answeredQuizzes.length) * 100) : 0;

  return (
    <motion.div
      variants={pageTransitionVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="space-y-6"
    >
      <section className="saas-card rounded-2xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#DFD8FF] bg-[#F1EEFF] px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#635BFF]">
              <GraduationCap className="h-3.5 w-3.5" />
              Agent 05 &bull; Cyber Awareness Training
            </div>
            <h1 className="font-display mt-3 text-xl font-extrabold text-[#172033] sm:text-2xl">
              Strengthen Your Cyber Instincts
            </h1>
            <p className="mt-1 text-sm text-[#667085]">
              Understand the manipulation tactics behind suspicious messages through real case-based
              challenges.
            </p>
          </div>

          <div className="min-w-[175px] rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] px-4 py-3">
            <div className="flex items-center justify-between gap-3 text-xs text-[#667085]">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Award className="h-3.5 w-3.5 text-[#635BFF]" />
                Session Score
              </span>
              <span className="font-mono font-bold tabular-nums text-[#172033]">
                {totalScore} / {answeredQuizzes.length}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-[#635BFF] transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {!activeRecord ? (
        <EmptyState
          icon={GraduationCap}
          title="No Investigation Quiz Active Yet"
          description="Agent 05 generates each awareness question directly from real investigation findings. Run an investigation first to unlock your tailored quiz."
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
      ) : (
        <div className="space-y-4">
          <div className="saas-card flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3">
            <p className="truncate text-xs text-[#172033]">
              <span className="font-semibold text-[#667085]">Investigated communication: </span>
              {activeRecord.result.original_message}
            </p>
            <RiskIndicator
              riskLevel={activeRecord.result.threat_assessment?.risk_level}
              compact
            />
          </div>

          <QuizCard
            key={activeRecord.id}
            quiz={activeRecord.result.cognitive_protection}
            existingValidation={activeRecord.quizValidation}
            onValidated={(res) => attachQuizResult(activeRecord.id, res)}
          />
        </div>
      )}
    </motion.div>
  );
}
