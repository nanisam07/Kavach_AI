import { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Fingerprint,
  GraduationCap,
  Info,
  Link2,
  Mail,
  Phone,
  Radar,
  ShieldAlert,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { AgentStreamEvent, FullAnalysisResponse } from "../../types/api";
import {
  buildHighlightedSegments,
  downloadInvestigationJson,
  formatConfidencePercent,
  formatTimestamp,
  getVerificationStatusStyle,
} from "../../utils/formatters";
import { Badge } from "../common/Badge";
import { ErrorState } from "../common/ErrorState";
import { RiskIndicator } from "../common/RiskIndicator";
import { AgentActivityTimeline } from "../investigation/AgentActivityTimeline";
import { RoutineTransactionCard } from "../investigation/RoutineTransactionCard";
import { ConvergenceDiagram } from "./ConvergenceDiagram";
import { EvidenceCard } from "./EvidenceCard";
import { KillChain } from "./KillChain";

interface ThreatReportProps {
  report: FullAnalysisResponse;
  recordId?: string;
  createdAt?: string;
  activityFeed?: AgentStreamEvent[];
}

export function ThreatReport({
  report,
  recordId,
  createdAt,
  activityFeed = [],
}: ThreatReportProps) {
  const navigate = useNavigate();
  const [showTimeline, setShowTimeline] = useState(false);

  const {
    original_message,
    psychology,
    intelligence,
    kill_chain,
    verification,
    threat_assessment,
    cognitive_protection,
  } = report;

  const spans = psychology?.manipulation_spans ?? [];
  const highlightedSegments = buildHighlightedSegments(original_message, spans);
  const categories = Array.from(new Set(spans.map((s) => s.category)));
  const matches = intelligence?.matches ?? [];
  const indicators = verification?.indicators ?? {
    urls: [],
    domains: [],
    phone_numbers: [],
    email_addresses: [],
  };
  const findings = verification?.findings ?? [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      className="space-y-6"
    >
      <section className="saas-card space-y-5 rounded-2xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E8EAF0] pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#667085]">
              <span className="font-mono font-semibold uppercase tracking-widest text-[#635BFF]">
                Intelligence Dossier
              </span>
              {recordId && (
                <span className="inline-flex items-center gap-1 rounded-md border border-[#E8EAF0] bg-[#F9FAFD] px-2 py-0.5 font-mono text-[11px] text-[#172033]">
                  <Fingerprint className="h-3 w-3 text-[#635BFF]" />
                  {recordId.slice(0, 8)}
                </span>
              )}
              {createdAt && (
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#667085]">
                  <Clock className="h-3 w-3" />
                  {formatTimestamp(createdAt)}
                </span>
              )}
            </div>
            <h2 className="font-display text-lg font-bold text-[#172033] sm:text-xl">
              Five-Agent Threat Investigation Report
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {cognitive_protection?.question && (
              <button
                type="button"
                onClick={() => navigate("/cognitive")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD8FF] bg-[#F1EEFF] px-3.5 py-2 text-xs font-semibold text-[#635BFF] transition hover:bg-[#E7E1FF]"
              >
                <GraduationCap className="h-4 w-4" />
                Open Quiz
              </button>
            )}
            <button
              type="button"
              onClick={() => downloadInvestigationJson(report, recordId)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#635BFF] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#5249F5]"
            >
              <Download className="h-4 w-4" />
              Download Investigation Report
            </button>
          </div>
        </div>

        <RiskIndicator
          riskLevel={threat_assessment?.risk_level}
          confidence={threat_assessment?.confidence}
        />

        <RoutineTransactionCard threat={threat_assessment} />

        {threat_assessment?.error && (
          <ErrorState title="Threat Assessment Error" message={threat_assessment.error} />
        )}

        {threat_assessment?.summary && (
          <p className="text-sm leading-relaxed text-[#172033]">{threat_assessment.summary}</p>
        )}

        {threat_assessment?.recommended_actions &&
          threat_assessment.recommended_actions.length > 0 && (
            <div className="rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-4">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                Recommended Action
              </p>
              <ul className="mt-2 space-y-1.5 text-sm text-[#172033]">
                {threat_assessment.recommended_actions.map((action) => (
                  <li key={action} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{action}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
      </section>

      <section className="saas-card space-y-4 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Brain className="h-4 w-4 text-[#635BFF]" />
            <h3 className="font-display text-base font-bold text-[#172033]">
              1. Psychological Intelligence (Agent 01)
            </h3>
          </div>
          {psychology?.risk_level && (
            <Badge className="border-[#DFD8FF] bg-[#F1EEFF] text-[#635BFF]">
              Signal: {psychology.risk_level}
            </Badge>
          )}
        </div>

        {psychology?.error ? (
          <ErrorState title="Psychological Analysis Unavailable" message={psychology.error} />
        ) : (
          <>
            {psychology?.summary && <p className="text-sm text-[#667085]">{psychology.summary}</p>}
            <div className="rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-4">
              <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-[#667085]">
                Analyzed Message &amp; Highlighted Spans
              </p>
              <p className="text-sm leading-relaxed text-[#172033]">
                {highlightedSegments.map((seg, i) =>
                  seg.highlighted ? (
                    <mark
                      key={`${seg.text}-${i}`}
                      className="mx-0.5 rounded border border-amber-300 bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-900"
                    >
                      {seg.text}
                    </mark>
                  ) : (
                    <span key={i}>{seg.text}</span>
                  )
                )}
              </p>
            </div>
            {categories.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-[#667085]">Detected Tactics:</span>
                {categories.map((cat) => (
                  <Badge key={cat} className="border-[#DFD8FF] bg-[#F1EEFF] text-[#635BFF]">
                    {cat}
                  </Badge>
                ))}
              </div>
            )}
            {spans.length > 0 && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {spans.map((span, idx) => (
                  <EvidenceCard key={`${span.text}-${idx}`} span={span} />
                ))}
              </div>
            )}
          </>
        )}
      </section>

      <section className="saas-card space-y-4 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Radar className="h-4 w-4 text-[#3B82F6]" />
            <h3 className="font-display text-base font-bold text-[#172033]">
              2. Scam Pattern Intelligence (Agent 02)
            </h3>
          </div>
          <span className="font-mono text-xs text-[#667085]">
            Threshold: {intelligence?.similarity_threshold ?? 0.25}
          </span>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-[#CFE0FF] bg-[#EAF2FF] p-3 text-xs text-[#172033]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#3B82F6]" />
          <span>{intelligence?.disclaimer}</span>
        </div>

        {matches.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {matches.map((match) => (
              <div
                key={match.id}
                className="rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-4 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-[11px] text-[#667085]">{match.id}</p>
                    <h4 className="font-display text-sm font-bold text-[#172033]">{match.title}</h4>
                  </div>
                  <Badge className="border-[#CFE0FF] bg-[#EAF2FF] text-[#3B82F6]">
                    {match.category}
                  </Badge>
                </div>
                <p className="mt-2 font-mono font-semibold text-[#635BFF]">
                  Similarity: {match.similarity_score.toFixed(4)}
                </p>
                <p className="mt-1.5 text-[#667085]">{match.explanation}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#667085]">{intelligence?.summary}</p>
        )}
      </section>

      <section className="saas-card space-y-4 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-[#3B82F6]" />
            <h3 className="font-display text-base font-bold text-[#172033]">
              3. Technical Evidence Verification (Agent 03)
            </h3>
          </div>
          <Badge className={getVerificationStatusStyle(verification?.overall_status)}>
            {verification?.overall_status ?? "UNABLE_TO_VERIFY"}
          </Badge>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "URLs", items: indicators.urls, icon: Link2 },
            { label: "Domains", items: indicators.domains, icon: Link2 },
            { label: "Phone Numbers", items: indicators.phone_numbers, icon: Phone },
            { label: "Emails", items: indicators.email_addresses, icon: Mail },
          ].map((group) => (
            <div
              key={group.label}
              className="rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-3.5"
            >
              <p className="flex items-center gap-1.5 text-xs font-medium text-[#667085]">
                <group.icon className="h-3.5 w-3.5 text-[#635BFF]" /> {group.label}
              </p>
              <div className="mt-2 space-y-1">
                {group.items.length > 0 ? (
                  group.items.map((item) => (
                    <code
                      key={item}
                      className="block break-all rounded border border-[#E8EAF0] bg-white px-2 py-1 text-[11px] text-[#172033]"
                    >
                      {item}
                    </code>
                  ))
                ) : (
                  <span className="text-xs text-[#8A94A6]">None extracted</span>
                )}
              </div>
            </div>
          ))}
        </div>

        {findings.length > 0 && (
          <div className="space-y-2">
            {findings.map((finding, idx) => (
              <div
                key={`${finding.indicator}-${idx}`}
                className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] px-3.5 py-2.5 text-xs"
              >
                <div>
                  <code className="font-semibold text-[#635BFF]">{finding.indicator}</code>
                  <p className="mt-0.5 text-[#172033]">{finding.detail}</p>
                </div>
                <Badge className="border-slate-200 bg-white text-[#172033]">
                  {finding.severity.toUpperCase()}
                </Badge>
              </div>
            ))}
          </div>
        )}

        {verification?.limitations && verification.limitations.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs">
            <p className="flex items-center gap-1.5 font-semibold text-amber-800">
              <AlertTriangle className="h-3.5 w-3.5" />
              Offline Verification Limitations
            </p>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-amber-900">
              {verification.limitations.map((lim) => (
                <li key={lim}>{lim}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="saas-card space-y-4 rounded-2xl p-5 sm:p-6">
        <h3 className="font-display text-base font-bold text-[#172033]">
          4. Kill-Chain Assessment (Agent 02)
        </h3>
        <KillChain stages={kill_chain?.stages ?? []} />
      </section>

      <section className="saas-card space-y-5 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-600" />
            <h3 className="font-display text-base font-bold text-[#172033]">
              5. Final Threat Assessment (Agent 04)
            </h3>
          </div>
          <span className="font-mono text-xs text-[#667085]">
            Confidence: {formatConfidencePercent(threat_assessment?.confidence)}
          </span>
        </div>

        <ConvergenceDiagram report={report} />

        {activityFeed.length > 0 && (
          <div>
            <button
              type="button"
              onClick={() => setShowTimeline((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] px-3.5 py-2 text-xs font-semibold text-[#172033] transition hover:bg-slate-100"
            >
              {showTimeline ? (
                <ChevronUp className="h-3.5 w-3.5 text-[#635BFF]" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-[#635BFF]" />
              )}
              {showTimeline
                ? "Hide Execution Timeline"
                : `View Execution Timeline (${activityFeed.length} events)`}
            </button>
            {showTimeline && (
              <div className="mt-3">
                <AgentActivityTimeline events={activityFeed} />
              </div>
            )}
          </div>
        )}
      </section>
    </motion.div>
  );
}
