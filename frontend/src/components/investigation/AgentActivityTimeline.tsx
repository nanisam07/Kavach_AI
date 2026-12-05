import { motion } from "framer-motion";
import { CheckCircle2, Loader2, MinusCircle, Terminal, XCircle } from "lucide-react";
import type { AgentStreamEvent } from "../../types/api";

function EventIcon({ status }: { status: AgentStreamEvent["status"] }) {
  switch (status) {
    case "RUNNING":
      return <Loader2 className="h-3.5 w-3.5 animate-spin text-[#635BFF]" />;
    case "SUCCESS":
      return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />;
    case "FAILED":
      return <XCircle className="h-3.5 w-3.5 text-red-600" />;
    case "SKIPPED":
    default:
      return <MinusCircle className="h-3.5 w-3.5 text-amber-600" />;
  }
}

export function AgentActivityTimeline({ events }: { events: AgentStreamEvent[] }) {
  return (
    <div className="rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-4">
      <div className="mb-3 flex items-center justify-between border-b border-[#E8EAF0] pb-2.5">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-[#635BFF]" />
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#172033]">
            Live Agent Activity Feed
          </h3>
        </div>
        <span className="font-mono text-[11px] tabular-nums text-[#667085]">
          {events.length} event{events.length === 1 ? "" : "s"}
        </span>
      </div>

      {events.length === 0 ? (
        <p className="py-4 text-center text-xs text-[#667085]">
          Awaiting execution telemetry from the Supervisor pipeline.
        </p>
      ) : (
        <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
          {events.map((ev, idx) => (
            <motion.div
              key={`${ev.step}-${ev.event}-${idx}`}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.16 }}
              className="flex items-start gap-2.5 rounded-lg border border-[#E8EAF0] bg-white px-3 py-2 text-xs"
            >
              <div className="mt-0.5 shrink-0">
                <EventIcon status={ev.status} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold tracking-wide text-[#635BFF]">
                    {ev.actor}
                  </span>
                  <span className="font-mono text-[10px] tabular-nums text-[#8A94A6]">
                    {new Date(ev.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <p className="mt-0.5 text-[#172033]">{ev.message}</p>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
