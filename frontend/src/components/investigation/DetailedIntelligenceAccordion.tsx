import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Brain,
  ChevronDown,
  ChevronUp,
  Info,
  Layers,
  Link2,
  Mail,
  Phone,
  Radar,
  ShieldAlert,
} from "lucide-react";
import type { AgentStreamEvent, FullAnalysisResponse } from "../../types/api";
import {
  buildHighlightedSegments,
  formatConfidencePercent,
  getVerificationStatusStyle,
} from "../../utils/formatters";
import { Badge } from "../common/Badge";
import { ErrorState } from "../common/ErrorState";
import { ConvergenceDiagram } from "../threat-report/ConvergenceDiagram";
import { EvidenceCard } from "../threat-report/EvidenceCard";
import { KillChain } from "../threat-report/KillChain";
import { AgentActivityTimeline } from "./AgentActivityTimeline";

interface DetailedIntelligenceAccordionProps {
  report: FullAnalysisResponse;
  activityFeed?: AgentStreamEvent[];
}

export function DetailedIntelligenceAccordion({
  report,
  activityFeed = [],
}: DetailedIntelligenceAccordionProps) {
  const [expanded, setExpanded] = useState(false);

  const {
    original_message,
    psychology,
    intelligence,
    kill_chain,
    verification,
    threat_assessment,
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
    <section className="saas-card rounded-2xl p-5 sm:p-6">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-4 text-left"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DFD8FF] bg-[#F1EEFF] text-[#635BFF]">
            <Layers className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-[#172033]">
              View Detailed Intelligence
            </h2>
            <p className="text-xs text-[#667085]">
              Inspect technical evidence across Psychological Intelligence, Scam Patterns,
              Verification, Kill Chain, and Threat Assessment.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] px-3 py-1.5 text-xs font-semibold text-[#635BFF] transition hover:border-[#DFD8FF] hover:bg-[#F1EEFF]">
          {expanded ? "Hide Details" : "Expand"}
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </span>
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="mt-6 space-y-6 border-t border-[#E8EAF0] pt-6">
              {/* A. Psychological Intelligence */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Brain className="h-4 w-4 text-[#635BFF]" />
                    <h3 className="font-display text-sm font-bold text-[#172033]">
                      A. Psychological Intelligence
                    </h3>
                  </div>
                  {psychology?.risk_level && (
                    <Badge className="border-[#DFD8FF] bg-[#F1EEFF] text-[#635BFF]">
                      Signal: {psychology.risk_level}
                    </Badge>
                  )}
                </div>

                {psychology?.error ? (
                  <ErrorState
                    title="Psychological Analysis Unavailable"
                    message={psychology.error}
                  />
                ) : (
                  <>
                    <div className="rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-4">
                      <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-[#667085]">
                        Message with Highlighted Manipulation Spans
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
                        <span className="text-xs text-[#667085]">Categories:</span>
                        {categories.map((cat) => (
                          <Badge
                            key={cat}
                            className="border-[#DFD8FF] bg-[#F1EEFF] text-[#635BFF]"
                          >
                            {cat}
                          </Badge>
                        ))}
                      </div>
                    )}

                    {spans.length > 0 ? (
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        {spans.map((span, idx) => (
                          <EvidenceCard key={`${span.text}-${idx}`} span={span} />
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[#667085]">
                        No psychological manipulation spans detected.
                      </p>
                    )}
                  </>
                )}
              </div>

              {/* B. Scam Intelligence */}
              <div className="space-y-4 border-t border-[#E8EAF0] pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Radar className="h-4 w-4 text-[#3B82F6]" />
                    <h3 className="font-display text-sm font-bold text-[#172033]">
                      B. Scam Intelligence &amp; Kill Chain
                    </h3>
                  </div>
                  <span className="font-mono text-xs text-[#667085]">
                    Threshold: {intelligence?.similarity_threshold ?? 0.25}
                  </span>
                </div>

                {intelligence?.error ? (
                  <ErrorState title="Pattern Matching Unavailable" message={intelligence.error} />
                ) : (
                  <>
                    <div className="flex items-start gap-2 rounded-xl border border-[#CFE0FF] bg-[#EAF2FF] p-3 text-xs text-[#172033]">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#3B82F6]" />
                      <span>
                        {intelligence?.disclaimer ??
                          "Similarity indicates lexical resemblance only and does not prove fraud."}
                      </span>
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
                                <h4 className="font-display text-sm font-bold text-[#172033]">
                                  {match.title}
                                </h4>
                              </div>
                              <Badge className="border-[#CFE0FF] bg-[#EAF2FF] text-[#3B82F6]">
                                {match.category}
                              </Badge>
                            </div>
                            <p className="mt-2 font-mono font-semibold text-[#635BFF]">
                              Similarity: {match.similarity_score.toFixed(4)} (
                              {Math.round(match.similarity_score * 100)}%)
                            </p>
                            <p className="mt-1.5 text-[#667085]">{match.explanation}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[#667085]">
                        {intelligence?.summary ?? "No similar scam templates met the threshold."}
                      </p>
                    )}
                  </>
                )}

                {kill_chain?.error ? (
                  <ErrorState title="Kill-Chain Unavailable" message={kill_chain.error} />
                ) : (
                  <KillChain stages={kill_chain?.stages ?? []} />
                )}
              </div>

              {/* C. Evidence Verification */}
              <div className="space-y-4 border-t border-[#E8EAF0] pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Link2 className="h-4 w-4 text-[#3B82F6]" />
                    <h3 className="font-display text-sm font-bold text-[#172033]">
                      C. Evidence Verification
                    </h3>
                  </div>
                  <Badge className={getVerificationStatusStyle(verification?.overall_status)}>
                    {verification?.overall_status ?? "UNABLE_TO_VERIFY"}
                  </Badge>
                </div>

                {verification?.error ? (
                  <ErrorState
                    title="Technical Verification Unavailable"
                    message={verification.error}
                  />
                ) : (
                  <>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <div className="rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-3">
                        <p className="flex items-center gap-1.5 text-xs font-medium text-[#667085]">
                          <Link2 className="h-3.5 w-3.5 text-[#635BFF]" /> URLs (Non-Clickable)
                        </p>
                        <div className="mt-2 space-y-1">
                          {indicators.urls.length > 0 ? (
                            indicators.urls.map((u) => (
                              <code
                                key={u}
                                className="block break-all rounded border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] text-amber-800"
                              >
                                {u}
                              </code>
                            ))
                          ) : (
                            <span className="text-xs text-[#8A94A6]">None</span>
                          )}
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-3">
                        <p className="text-xs font-medium text-[#667085]">Domains</p>
                        <div className="mt-2 space-y-1">
                          {indicators.domains.length > 0 ? (
                            indicators.domains.map((d) => (
                              <code
                                key={d}
                                className="block break-all rounded border border-[#E8EAF0] bg-white px-2 py-1 text-[11px] text-[#172033]"
                              >
                                {d}
                              </code>
                            ))
                          ) : (
                            <span className="text-xs text-[#8A94A6]">None</span>
                          )}
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-3">
                        <p className="flex items-center gap-1.5 text-xs font-medium text-[#667085]">
                          <Phone className="h-3.5 w-3.5 text-[#635BFF]" /> Phone Numbers
                        </p>
                        <div className="mt-2 space-y-1">
                          {indicators.phone_numbers.length > 0 ? (
                            indicators.phone_numbers.map((p) => (
                              <code
                                key={p}
                                className="block rounded border border-[#E8EAF0] bg-white px-2 py-1 text-[11px] text-[#172033]"
                              >
                                {p}
                              </code>
                            ))
                          ) : (
                            <span className="text-xs text-[#8A94A6]">None</span>
                          )}
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-3">
                        <p className="flex items-center gap-1.5 text-xs font-medium text-[#667085]">
                          <Mail className="h-3.5 w-3.5 text-[#635BFF]" /> Emails
                        </p>
                        <div className="mt-2 space-y-1">
                          {indicators.email_addresses.length > 0 ? (
                            indicators.email_addresses.map((e) => (
                              <code
                                key={e}
                                className="block break-all rounded border border-[#E8EAF0] bg-white px-2 py-1 text-[11px] text-[#172033]"
                              >
                                {e}
                              </code>
                            ))
                          ) : (
                            <span className="text-xs text-[#8A94A6]">None</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {findings.length > 0 && (
                      <div className="space-y-2">
                        {findings.map((f, idx) => (
                          <div
                            key={`${f.indicator}-${idx}`}
                            className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] px-3.5 py-2.5 text-xs"
                          >
                            <div>
                              <code className="font-semibold text-[#635BFF]">{f.indicator}</code>
                              <p className="mt-0.5 text-[#172033]">{f.detail}</p>
                            </div>
                            <Badge className="border-slate-200 bg-white text-[#172033]">
                              {f.severity.toUpperCase()}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    )}

                    {verification?.limitations && verification.limitations.length > 0 && (
                      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs">
                        <p className="flex items-center gap-1.5 font-semibold text-amber-800">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Offline Verification vs. Live Reputation
                        </p>
                        <ul className="mt-1.5 list-disc space-y-1 pl-5 text-amber-900">
                          {verification.limitations.map((lim) => (
                            <li key={lim}>{lim}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* D. Threat Assessment */}
              <div className="space-y-4 border-t border-[#E8EAF0] pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-amber-600" />
                    <h3 className="font-display text-sm font-bold text-[#172033]">
                      D. Threat Assessment
                    </h3>
                  </div>
                  <span className="font-mono text-xs text-[#667085]">
                    Confidence: {formatConfidencePercent(threat_assessment?.confidence)}
                  </span>
                </div>

                <ConvergenceDiagram report={report} />

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <div className="rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-4 text-xs">
                    <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#635BFF]">
                      Supporting Evidence
                    </h4>
                    <ul className="mt-2 space-y-1.5 text-[#172033]">
                      {(threat_assessment?.supporting_evidence ?? []).map((ev) => (
                        <li key={ev}>&bull; {ev}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-4 text-xs">
                    <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-700">
                      Uncertainties
                    </h4>
                    <ul className="mt-2 space-y-1.5 text-[#667085]">
                      {(threat_assessment?.uncertainties ?? []).map((u) => (
                        <li key={u}>&bull; {u}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {activityFeed.length > 0 && <AgentActivityTimeline events={activityFeed} />}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
