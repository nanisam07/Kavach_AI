import { ArrowRight, Brain, Link2, Radar, ShieldAlert } from "lucide-react";
import type { FullAnalysisResponse } from "../../types/api";

export function ConvergenceDiagram({ report }: { report: FullAnalysisResponse }) {
  const psychCount = report.psychology?.manipulation_spans?.length ?? 0;
  const matchCount = report.intelligence?.matches?.length ?? 0;
  const kcDetected = report.kill_chain?.detected_stage_count ?? 0;
  const verStatus = report.verification?.overall_status ?? "UNABLE_TO_VERIFY";
  const risk = report.threat_assessment?.risk_level ?? "INSUFFICIENT EVIDENCE";

  const streams = [
    {
      label: "Psychological Intelligence",
      metric: `${psychCount} span${psychCount === 1 ? "" : "s"}`,
      icon: Brain,
      accent: "border-[#DFD8FF] bg-[#F1EEFF] text-[#635BFF]",
    },
    {
      label: "Scam Intelligence",
      metric: `${matchCount} match${matchCount === 1 ? "" : "es"} · ${kcDetected} stage${kcDetected === 1 ? "" : "s"}`,
      icon: Radar,
      accent: "border-[#CFE0FF] bg-[#EAF2FF] text-[#3B82F6]",
    },
    {
      label: "Evidence Verification",
      metric: verStatus,
      icon: Link2,
      accent: "border-[#CFE0FF] bg-[#EAF2FF] text-[#2563EB]",
    },
  ];

  return (
    <div className="rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-4">
      <p className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
        Evidence Convergence Flow (Agents 01–03 &rarr; Agent 04)
      </p>
      <div className="grid grid-cols-1 items-center gap-3 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-6">
          {streams.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.label}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#E8EAF0] bg-white px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className={`rounded-lg border p-1 ${s.accent}`}>
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="font-semibold text-[#172033]">{s.label}</span>
                </div>
                <span className="font-mono text-[11px] text-[#667085]">{s.metric}</span>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-center lg:col-span-1">
          <ArrowRight className="h-5 w-5 rotate-90 text-[#635BFF] lg:rotate-0" />
        </div>

        <div className="rounded-xl border border-[#DFD8FF] bg-[#F1EEFF]/70 p-4 lg:col-span-5">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="h-5 w-5 text-[#635BFF]" />
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#667085]">
                Agent 04 Synthesis
              </p>
              <p className="font-display text-sm font-bold text-[#172033]">{risk}</p>
            </div>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#667085]">
            Risk reflects weighted evidence quality across all three analytical streams alongside
            explicit uncertainty reporting—never simple alert counts.
          </p>
        </div>
      </div>
    </div>
  );
}
