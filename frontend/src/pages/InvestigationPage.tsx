import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Download,
  FileText,
  GraduationCap,
  ImageUp,
  Lock,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import toast from "react-hot-toast";
import { pageTransitionVariants } from "../animations/variants";
import { ErrorState } from "../components/common/ErrorState";
import { RiskIndicator } from "../components/common/RiskIndicator";
import { AgentProgressStrip } from "../components/investigation/AgentProgressStrip";
import { DetailedIntelligenceAccordion } from "../components/investigation/DetailedIntelligenceAccordion";
import { FileUploader } from "../components/investigation/FileUploader";
import { GuidanceSection } from "../components/investigation/GuidanceSection";
import { MessageEditor } from "../components/investigation/MessageEditor";
import { RoutineTransactionCard } from "../components/investigation/RoutineTransactionCard";
import { UnderstandingThreatSection } from "../components/investigation/UnderstandingThreatSection";
import { QuizCard } from "../components/quiz/QuizCard";
import { useInvestigationStore } from "../hooks/useInvestigationStore";
import { analyzeMessageStreamApi } from "../services/api";
import type { AgentStreamEvent } from "../types/api";
import { downloadInvestigationJson } from "../utils/formatters";

type InputMode = "text" | "screenshot";

export function InvestigationPage() {
  const {
    activeRecord,
    recordInvestigation,
    clearActiveSelection,
    attachQuizResult,
  } = useInvestigationStore();

  const [mode, setMode] = useState<InputMode>("text");
  const [messageText, setMessageText] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [liveEvents, setLiveEvents] = useState<AgentStreamEvent[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const runInvestigation = async (rawText: string, sourceType: InputMode) => {
    const trimmed = rawText.trim();
    if (!trimmed) {
      const msg = "Please enter or extract a non-empty message before running analysis.";
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    setErrorMsg(null);
    setLiveEvents([]);
    setIsAnalyzing(true);
    const collectedEvents: AgentStreamEvent[] = [];

    try {
      const response = await analyzeMessageStreamApi(rawText, (ev) => {
        collectedEvents.push(ev);
        setLiveEvents((prev) => [...prev, ev]);
      });
      recordInvestigation(response, sourceType, collectedEvents);
      toast.success("Investigation dossier generated.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to analyze message.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleStartNewInvestigation = () => {
    clearActiveSelection();
    setMessageText("");
    setLiveEvents([]);
    setErrorMsg(null);
    setMode("text");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const activeResult = activeRecord?.result ?? null;
  const activeFeed =
    activeRecord && activeRecord.activityFeed.length > 0
      ? activeRecord.activityFeed
      : liveEvents;

  return (
    <motion.div
      variants={pageTransitionVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="space-y-8"
    >
      {/* SECTION 1: MESSAGE INPUT */}
      <section className="saas-card rounded-2xl p-6 sm:p-7">
        <div className="space-y-1">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#635BFF]">
            Step 1 &bull; Message Input
          </p>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#172033]">
            New Investigation
          </h1>
          <p className="text-sm text-[#667085]">
            Investigate suspicious communications before they become threats.
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-2 sm:inline-grid sm:grid-cols-2 sm:rounded-xl sm:border sm:border-[#E8EAF0] sm:bg-[#F9FAFD] sm:p-1">
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => setMode("text")}
            className={`inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition sm:border-0 ${
              mode === "text"
                ? "border-[#DFD8FF] bg-white text-[#635BFF] shadow-sm"
                : "border-[#E8EAF0] text-[#667085] hover:text-[#172033]"
            }`}
          >
            <FileText className="h-4 w-4" />
            Paste Message
          </button>
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => setMode("screenshot")}
            className={`inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition sm:border-0 ${
              mode === "screenshot"
                ? "border-[#DFD8FF] bg-white text-[#635BFF] shadow-sm"
                : "border-[#E8EAF0] text-[#667085] hover:text-[#172033]"
            }`}
          >
            <ImageUp className="h-4 w-4" />
            Upload Screenshot
          </button>
        </div>

        <div className="mt-5">
          {mode === "text" ? (
            <MessageEditor
              value={messageText}
              onChange={setMessageText}
              onAnalyze={() => void runInvestigation(messageText, "text")}
              disabled={isAnalyzing}
            />
          ) : (
            <FileUploader
              isAnalyzing={isAnalyzing}
              onConfirmAnalyze={(reviewedText) => void runInvestigation(reviewedText, "screenshot")}
            />
          )}
        </div>

        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] px-4 py-3 text-xs text-[#667085]">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#635BFF]" />
          <span>
            Your investigation is processed locally for analysis. Never submit passwords, OTPs, or
            other sensitive authentication credentials. Suspicious URLs are never visited
            automatically.
          </span>
        </div>
      </section>

      {errorMsg && (
        <ErrorState
          title="Investigation Error"
          message={errorMsg}
          onRetry={
            mode === "text" && messageText.trim()
              ? () => void runInvestigation(messageText, "text")
              : undefined
          }
        />
      )}

      {/* SECTION 2: FIVE-AGENT ANALYSIS */}
      {(isAnalyzing || activeResult) && (
        <AgentProgressStrip
          isRunning={isAnalyzing}
          events={activeFeed}
          agentStatus={isAnalyzing ? undefined : activeResult?.agent_status}
        />
      )}

      {/* SECTIONS 3–9: GUIDED REPORT & QUIZ */}
      <AnimatePresence mode="wait">
        {!isAnalyzing && activeResult && activeRecord && (
          <motion.div
            key={activeRecord.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-8"
          >
            {/* SECTION 3: RISK CLASSIFICATION */}
            <section className="saas-card space-y-4 rounded-2xl p-6">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#635BFF]">
                  Final Risk Classification
                </p>
                <h2 className="font-display mt-1 text-lg font-bold text-[#172033]">
                  Agent 04 Threat Determination
                </h2>
              </div>

              <RiskIndicator
                riskLevel={activeResult.threat_assessment?.risk_level}
                confidence={activeResult.threat_assessment?.confidence}
              />

              <RoutineTransactionCard threat={activeResult.threat_assessment} />

              {activeResult.threat_assessment?.error && (
                <ErrorState
                  title="Threat Assessment Error"
                  message={activeResult.threat_assessment.error}
                />
              )}

              {activeResult.threat_assessment?.summary && (
                <p className="text-sm leading-relaxed text-[#172033]">
                  {activeResult.threat_assessment.summary}
                </p>
              )}

              {activeResult.threat_assessment?.recommended_actions?.[0] && (
                <div className="flex items-start gap-2.5 rounded-xl border border-[#CFE0FF] bg-[#EAF2FF]/70 p-4 text-sm text-[#172033]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3B82F6]" />
                  <div>
                    <span className="font-semibold text-[#172033]">Immediate Action: </span>
                    {activeResult.threat_assessment.recommended_actions[0]}
                  </div>
                </div>
              )}
            </section>

            {/* SECTION 4: UNDERSTAND THIS THREAT */}
            <UnderstandingThreatSection report={activeResult} />

            {/* SECTIONS 5 & 6: WHAT YOU SHOULD DO / AVOID */}
            <GuidanceSection report={activeResult} />

            {/* SECTION 7: DETAILED INTELLIGENCE */}
            <DetailedIntelligenceAccordion report={activeResult} activityFeed={activeFeed} />

            {/* SECTION 8: COGNITIVE PROTECTION QUIZ */}
            <section className="space-y-4">
              <div>
                <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-widest text-[#635BFF]">
                  <GraduationCap className="h-3.5 w-3.5" />
                  Agent 05 Cognitive Protection
                </div>
                <h2 className="font-display mt-1 text-lg font-bold text-[#172033]">
                  Test Your Scam Awareness
                </h2>
                <p className="text-xs text-[#667085]">
                  Learn to recognize the warning signs before encountering them again.
                </p>
              </div>

              <QuizCard
                quiz={activeResult.cognitive_protection}
                existingValidation={activeRecord.quizValidation}
                onValidated={(validation) => attachQuizResult(activeRecord.id, validation)}
              />
            </section>

            {/* SECTION 9: EXPORT REPORT */}
            <section className="saas-card flex flex-col items-start justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-[#172033]">
                    Investigation Complete
                  </h2>
                  <p className="text-xs text-[#667085]">
                    Export the complete five-agent JSON dossier or start a fresh investigation.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => downloadInvestigationJson(activeResult, activeRecord.id)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#635BFF] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#5249F5]"
                >
                  <Download className="h-4 w-4" />
                  Download JSON Report
                </button>
                <button
                  type="button"
                  onClick={handleStartNewInvestigation}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#E8EAF0] bg-white px-4 py-2 text-xs font-semibold text-[#172033] transition hover:border-slate-300 hover:bg-slate-50"
                >
                  <RotateCcw className="h-4 w-4" />
                  New Investigation
                </button>
              </div>
            </section>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
