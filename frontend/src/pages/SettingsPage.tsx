import { motion } from "framer-motion";
import { RefreshCw, Server, ShieldCheck, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { pageTransitionVariants } from "../animations/variants";
import { ErrorState } from "../components/common/ErrorState";
import { useInvestigationStore } from "../hooks/useInvestigationStore";
import { API_BASE_URL } from "../services/api";

export function SettingsPage() {
  const {
    health,
    connectionState,
    healthError,
    refreshHealth,
    sessionHistory,
    clearSessionHistory,
  } = useInvestigationStore();

  return (
    <motion.div
      variants={pageTransitionVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="space-y-6"
    >
      <section className="saas-card rounded-2xl p-6">
        <h1 className="font-display text-xl font-extrabold text-[#172033]">
          System Settings &amp; Diagnostics
        </h1>
        <p className="mt-1 text-sm text-[#667085]">
          Inspect backend connectivity, API environment configuration, and privacy safeguards.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="saas-card space-y-4 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-[#635BFF]" />
              <h2 className="font-display text-base font-bold text-[#172033]">
                Backend Connection
              </h2>
            </div>
            <button
              type="button"
              onClick={() => void refreshHealth()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] px-3 py-1.5 text-xs font-semibold text-[#172033] transition hover:border-[#DFD8FF] hover:bg-[#F1EEFF] hover:text-[#635BFF]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Test Connection
            </button>
          </div>

          <div className="space-y-2.5 rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-4 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-[#667085]">Configured API Base URL</span>
              <code className="font-semibold text-[#635BFF]">{API_BASE_URL}</code>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#667085]">Connection State</span>
              <span className="font-semibold uppercase text-[#172033]">{connectionState}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#667085]">Backend Version</span>
              <span className="font-mono text-[#172033]">{health?.version ?? "N/A"}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#667085]">OCR Engine</span>
              <span className="text-[#172033]">
                {health ? (health.ocr_available ? "Available (In-Memory)" : "Unavailable") : "N/A"}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#667085]">Persistent Storage</span>
              <span className="text-[#172033]">
                {health?.persistent_history ? "Enabled" : "Disabled (Session Only)"}
              </span>
            </div>
          </div>

          {healthError && (
            <ErrorState
              title="Backend Health Check Failed"
              message={healthError}
              onRetry={() => void refreshHealth()}
            />
          )}
        </section>

        <section className="saas-card space-y-4 rounded-2xl p-5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <h2 className="font-display text-base font-bold text-[#172033]">
              Privacy &amp; Session Controls
            </h2>
          </div>

          <ul className="space-y-2 rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-4 text-xs leading-relaxed text-[#667085]">
            <li>&bull; Screenshots are processed in memory for OCR and are not saved to disk.</li>
            <li>&bull; Extracted URLs are rendered as non-clickable text and are never visited.</li>
            <li>&bull; Investigation history stays in browser memory for the current session only.</li>
          </ul>

          <div className="flex items-center justify-between rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-4">
            <div>
              <p className="text-xs font-semibold text-[#172033]">In-Memory Session Records</p>
              <p className="text-xs text-[#667085]">
                {sessionHistory.length} investigation(s) stored in this session
              </p>
            </div>
            <button
              type="button"
              disabled={sessionHistory.length === 0}
              onClick={() => {
                clearSessionHistory();
                toast.success("Session history cleared.");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Session
            </button>
          </div>
        </section>
      </div>
    </motion.div>
  );
}
