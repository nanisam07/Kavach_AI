import { motion } from "framer-motion";
import { AlertCircle, ArrowRight, CheckCircle2, HelpCircle, MinusCircle } from "lucide-react";
import type { KillChainStage, KillChainStatus } from "../../types/api";
import { getKillChainStatusStyle } from "../../utils/formatters";
import { Badge } from "../common/Badge";

function StatusIcon({ status }: { status: KillChainStatus }) {
  switch (status) {
    case "DETECTED":
      return <AlertCircle className="h-4 w-4 text-red-600" />;
    case "POSSIBLE":
      return <HelpCircle className="h-4 w-4 text-amber-600" />;
    case "UNKNOWN":
      return <HelpCircle className="h-4 w-4 text-slate-500" />;
    case "NOT_DETECTED":
    default:
      return <MinusCircle className="h-4 w-4 text-slate-400" />;
  }
}

export function KillChain({ stages }: { stages: KillChainStage[] }) {
  if (!stages || stages.length === 0) {
    return (
      <p className="text-xs text-[#667085]">
        No kill-chain stage breakdown returned by Agent 02.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
      {stages.map((stage, idx) => (
        <motion.div
          key={stage.stage}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, delay: idx * 0.05 }}
          className={`relative flex flex-col justify-between rounded-xl border p-4 ${
            stage.status === "DETECTED"
              ? "border-red-200 bg-red-50/60"
              : stage.status === "POSSIBLE"
              ? "border-amber-200 bg-amber-50/60"
              : "border-[#E8EAF0] bg-[#F9FAFD]"
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold text-[#667085]">
                STAGE 0{idx + 1}
              </span>
              {stage.status === "DETECTED" ? (
                <CheckCircle2 className="h-4 w-4 text-red-600" />
              ) : (
                <StatusIcon status={stage.status} />
              )}
            </div>

            <h4 className="font-display mt-2 text-sm font-bold text-[#172033]">
              {stage.stage.toUpperCase()}
            </h4>

            <div className="mt-2">
              <Badge className={getKillChainStatusStyle(stage.status)}>{stage.status}</Badge>
            </div>

            <p className="mt-2.5 text-xs leading-relaxed text-[#667085]">{stage.explanation}</p>
          </div>

          <div className="mt-3 space-y-2">
            {stage.evidence && stage.evidence.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {stage.evidence.map((ev) => (
                  <code
                    key={ev}
                    className="rounded border border-[#DFD8FF] bg-white px-2 py-0.5 text-[11px] font-medium text-[#635BFF]"
                  >
                    &ldquo;{ev}&rdquo;
                  </code>
                ))}
              </div>
            )}
            {idx < stages.length - 1 && (
              <div className="hidden items-center justify-end text-slate-300 xl:flex">
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
            )}
          </div>
        </motion.div>
      ))}
    </div>
  );
}
