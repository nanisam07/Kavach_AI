import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Award, CheckCircle2, Loader2, ShieldCheck, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import { validateQuizAnswerApi } from "../../services/api";
import type { QuizPayload, QuizValidationResult } from "../../types/api";
import { ErrorState } from "../common/ErrorState";

interface QuizCardProps {
  quiz: QuizPayload;
  existingValidation?: QuizValidationResult;
  onValidated?: (result: QuizValidationResult) => void;
}

export function QuizCard({ quiz, existingValidation, onValidated }: QuizCardProps) {
  const [selectedOption, setSelectedOption] = useState<string>(
    existingValidation?.selected_answer ?? ""
  );
  const [submitting, setSubmitting] = useState(false);
  const [validation, setValidation] = useState<QuizValidationResult | null>(
    existingValidation ?? null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (quiz.error || !quiz.question || !quiz.options || quiz.options.length === 0) {
    return (
      <ErrorState
        title="Quiz Generation Unavailable"
        message={
          quiz.error || "Agent 05 did not return a valid awareness question for this investigation."
        }
      />
    );
  }

  const handleSubmit = async () => {
    if (!selectedOption) {
      toast.error("Please select an answer option first.");
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const result = await validateQuizAnswerApi(quiz, selectedOption);
      setValidation(result);
      onValidated?.(result);
      if (result.is_correct) {
        toast.success("Correct! Cyber awareness reinforced.");
      } else {
        toast("Review the safety explanation below.");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Quiz validation request failed.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="saas-card space-y-5 rounded-2xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD8FF] bg-[#F1EEFF] px-3 py-1 text-xs font-semibold text-[#635BFF]">
          <ShieldCheck className="h-3.5 w-3.5" />
          Agent 05 Awareness Challenge
        </span>
        {validation && (
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#635BFF]">
            <Award className="h-4 w-4" />
            Score: {validation.score}/{validation.max_score} ({validation.percentage}%)
          </span>
        )}
      </div>

      <h3 className="font-display text-base font-bold leading-relaxed text-[#172033] sm:text-lg">
        {quiz.question}
      </h3>

      <div className="space-y-2.5" role="radiogroup" aria-label="Quiz answer options">
        {quiz.options.map((opt) => {
          const letterMatch = opt.match(/^([A-Da-d])[.)]/);
          const letter = letterMatch ? letterMatch[1].toUpperCase() : opt;
          const isSelected = selectedOption === letter;
          const isSubmitted = Boolean(validation);
          const isCorrectChoice = validation?.correct_answer === letter;
          const isWrongSelected =
            isSubmitted && isSelected && !validation?.is_correct;

          let cardClass =
            "border-[#E8EAF0] bg-[#F9FAFD] hover:border-[#635BFF]/45 hover:bg-[#F1EEFF]/45 text-[#172033]";
          if (isSubmitted) {
            if (isCorrectChoice) {
              cardClass = "border-emerald-300 bg-emerald-50 text-emerald-900 font-medium";
            } else if (isWrongSelected) {
              cardClass = "border-red-300 bg-red-50 text-red-900";
            } else {
              cardClass = "border-[#E8EAF0] bg-white text-[#667085]";
            }
          } else if (isSelected) {
            cardClass =
              "border-[#635BFF] bg-[#F1EEFF] text-[#172033] font-medium ring-2 ring-[#635BFF]/15";
          }

          return (
            <motion.button
              key={opt}
              type="button"
              disabled={isSubmitted || submitting}
              whileTap={isSubmitted ? undefined : { scale: 0.995 }}
              onClick={() => setSelectedOption(letter)}
              className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition ${cardClass}`}
            >
              <span>{opt}</span>
              {isSubmitted && isCorrectChoice && (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              )}
              {isSubmitted && isWrongSelected && (
                <XCircle className="h-4 w-4 shrink-0 text-red-600" />
              )}
            </motion.button>
          );
        })}
      </div>

      {errorMsg && <ErrorState title="Quiz Validation Error" message={errorMsg} />}

      {!validation && (
        <div className="flex justify-end">
          <button
            type="button"
            disabled={!selectedOption || submitting}
            onClick={() => void handleSubmit()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#635BFF] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#5249F5] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Submit Answer
          </button>
        </div>
      )}

      <AnimatePresence>
        {validation && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`space-y-3 rounded-xl border p-4 ${
              validation.is_correct
                ? "border-emerald-200 bg-emerald-50/80"
                : "border-amber-200 bg-amber-50/80"
            }`}
          >
            <div className="flex items-center gap-2">
              {validation.is_correct ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              ) : (
                <XCircle className="h-5 w-5 text-amber-600" />
              )}
              <p className="text-sm font-semibold text-[#172033]">{validation.feedback}</p>
            </div>

            <div className="space-y-2 text-xs leading-relaxed text-[#172033]">
              <p>
                <span className="font-semibold">Why this is safe: </span>
                {validation.explanation}
              </p>
              <p>
                <span className="font-semibold text-[#635BFF]">Key Learning Point: </span>
                {validation.learning_point}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <p className="border-t border-[#E8EAF0] pt-3 text-center text-xs italic text-[#667085]">
        &ldquo;Every suspicious message is an opportunity to become harder to deceive.&rdquo;
      </p>
    </div>
  );
}
