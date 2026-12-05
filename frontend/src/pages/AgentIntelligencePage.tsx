import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import {
  ArrowDown,
  Brain,
  Cpu,
  FileText,
  GraduationCap,
  Info,
  Link2,
  Radar,
  ScanText,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import { pageTransitionVariants, staggerContainerVariants } from "../animations/variants";
import { Badge } from "../components/common/Badge";

interface AgentSpec {
  number: string;
  id: string;
  name: string;
  icon: LucideIcon;
  accent: string;
  purpose: string;
  inputs: string;
  outputs: string;
  technologies: string;
  contribution: string;
  responsibilities: string[];
  analysisProcess: string[];
  outputStructure: string;
  exampleContribution: string;
}

const AGENT_SPECS: AgentSpec[] = [
  {
    number: "01",
    id: "agent-01",
    name: "Psychological Intelligence",
    icon: Brain,
    accent: "border-[#DFD8FF] bg-[#F1EEFF] text-[#635BFF]",
    purpose:
      "Detect fear, urgency, greed, false authority, social pressure and intimidation.",
    inputs: "Submitted message text string.",
    outputs:
      "risk_level (LOW/MEDIUM/HIGH), summary, exact verbatim manipulation_spans with confidence, and verification_steps.",
    technologies: "Deterministic Python regex/rules + optional Gemini or Groq LLM (env-configured)",
    contribution:
      "Surfaces emotional pressure tactics and exact manipulative phrases without fabricating text.",
    responsibilities: [
      "Identify exact substrings exhibiting Fear, Urgency, Greed, False Authority, Social Pressure, or Intimidation.",
      "Assign per-span confidence scores in [0, 1] and explain psychological influence.",
      "Calibrate psychological risk based on actual evidence rather than defaulting to HIGH.",
    ],
    analysisProcess: [
      "Checks if GEMINI_API_KEY / GOOGLE_API_KEY or GROQ_API_KEY is configured.",
      "If configured, requests strict JSON and strips any span not verbatim in the source text.",
      "If no API key is present or the LLM call fails, executes deterministic Python pattern rules.",
    ],
    outputStructure:
      '{ "risk_level": "HIGH", "summary": "...", "manipulation_spans": [{ "text", "category", "explanation", "confidence" }], "verification_steps": [...] }',
    exampleContribution:
      'Flags "account will be blocked" as Fear (0.95) and "immediately" as Urgency (0.88).',
  },
  {
    number: "02",
    id: "agent-02",
    name: "Scam Intelligence",
    icon: Radar,
    accent: "border-[#CFE0FF] bg-[#EAF2FF] text-[#3B82F6]",
    purpose:
      "Compare messages against known scam patterns and identify suspicious kill-chain stages.",
    inputs: "Submitted message text + 24 synthetic patterns in data/scam_patterns.json.",
    outputs:
      "find_similar_scams() similarity matches (>= 0.25) and build_kill_chain() 4-stage breakdown.",
    technologies: "Deterministic Python + scikit-learn TfidfVectorizer & cosine_similarity",
    contribution:
      "Identifies lexical resemblance to known scam templates and maps attack progression across four stages.",
    responsibilities: [
      "Compute TF-IDF cosine similarity against 24 scam templates across 12 scam categories.",
      "Filter out coincidental common-word overlap below the 0.25 threshold.",
      "Evaluate Hook, Trust Building, Credential Theft, and Financial Exploitation without inventing stages.",
    ],
    analysisProcess: [
      "Vectorizes submitted text using unigrams/bigrams and compares against cached scam pattern matrix.",
      "Marks generic KYC verification requests as POSSIBLE rather than confirmed Credential Theft.",
      "Appends explicit disclaimer that lexical similarity alone never proves fraud.",
    ],
    outputStructure:
      '{ "matches": [...], "has_meaningful_match": bool } + { "stages": [{ "stage", "status", "evidence", "explanation" }] }',
    exampleContribution:
      'Matches "Bank KYC Expiry & Account Block Scam" (0.6489) and marks Hook as DETECTED while keeping generic KYC as POSSIBLE.',
  },
  {
    number: "03",
    id: "agent-03",
    name: "Evidence Verification",
    icon: Link2,
    accent: "border-[#CFE0FF] bg-[#EAF2FF] text-[#2563EB]",
    purpose:
      "Extract and examine URLs, domains, phone numbers, email addresses and technical indicators.",
    inputs: "Submitted message text string.",
    outputs:
      "Extracted indicators, structural findings, overall_status, summary, and verification limitations.",
    technologies: "Deterministic Python regex parsing, urllib.parse, and ipaddress",
    contribution:
      "Supplies objective technical artifact checks while explicitly reporting offline verification limits.",
    responsibilities: [
      "Extract URLs, domains, phone numbers (excluding currency amounts), and email addresses.",
      "Detect unencrypted HTTP, URL shorteners, IP hosts, punycode ('xn--'), executables, and free-webmail mismatches.",
      "Never visit suspicious links or invent external domain reputation scores.",
    ],
    analysisProcess: [
      "Runs safe syntactic extraction across the message string.",
      "Assigns VERIFIED_SUSPICIOUS, POTENTIALLY_SUSPICIOUS, NO_SUSPICIOUS_EVIDENCE_FOUND, or UNABLE_TO_VERIFY.",
      "Records explicit limitation whenever live external reputation services are unconfigured.",
    ],
    outputStructure:
      '{ "indicators": { "urls", "domains", "phone_numbers", "email_addresses" }, "findings": [...], "overall_status": "...", "limitations": [...] }',
    exampleContribution:
      'Extracts "http://bit.ly/verify-secure-bank", flags unencrypted HTTP + URL shortener, and marks VERIFIED_SUSPICIOUS.',
  },
  {
    number: "04",
    id: "agent-04",
    name: "Threat Assessment",
    icon: ShieldAlert,
    accent: "border-amber-200 bg-amber-50 text-amber-700",
    purpose:
      "Combine findings from the first three agents to determine an evidence-based risk classification.",
    inputs:
      "Outputs from Agent 01 (psychology), Agent 02 (intelligence & kill_chain), and Agent 03 (verification).",
    outputs:
      "risk_level (HIGH RISK / MEDIUM RISK / LOW RISK / INSUFFICIENT EVIDENCE), supporting_evidence, confidence, uncertainties, and recommended_actions.",
    technologies: "Deterministic Python evidence-weighted synthesis rules",
    contribution:
      "Produces the final calibrated risk classification while making missing or conflicting evidence transparent.",
    responsibilities: [
      "Weigh confirmed evidence quality instead of naively counting agent alerts.",
      "Distinguish DETECTED kill-chain stages from POSSIBLE prompts.",
      "Allow genuine notifications with no threat signals to receive LOW RISK.",
    ],
    analysisProcess: [
      "Validates usability of upstream agent outputs and logs missing/errored modules in uncertainties.",
      "Refuses to escalate lexical similarity alone into HIGH RISK without corroborating evidence.",
      "Generates tailored, non-redundant recommended user actions.",
    ],
    outputStructure:
      '{ "risk_level": "HIGH RISK", "summary": "...", "supporting_evidence": [...], "confidence": 0.88, "uncertainties": [...], "recommended_actions": [...] }',
    exampleContribution:
      "Correlates Fear/Urgency + Hook DETECTED + Bank KYC resemblance into HIGH RISK while noting generic KYC is unconfirmed credential theft.",
  },
  {
    number: "05",
    id: "agent-05",
    name: "Cognitive Protection",
    icon: GraduationCap,
    accent: "border-emerald-200 bg-emerald-50 text-emerald-700",
    purpose: "Generate a contextual cybersecurity awareness quiz based on the investigation.",
    inputs: "Original message + Agent 04 threat_assessment + Agent 01–03 outputs.",
    outputs:
      "One tailored multiple-choice question (4 options, explanation, learning_point) + deterministic validate_answer().",
    technologies: "Deterministic Python question selector & answer validator",
    contribution:
      "Turns every investigation into practical scam-recognition training without leaking answers prematurely.",
    responsibilities: [
      "Select a scenario matching observed evidence (links, OTPs, KYC, utility, lottery, parcel, genuine, or ambiguous).",
      "Never fabricate OTPs or URLs in a quiz if absent from the message.",
      "Validate selected answers deterministically in Python via /api/quiz/validate.",
    ],
    analysisProcess: [
      "Inspects verified URLs, message tokens, threat risk level, and manipulation categories.",
      "Builds 4 realistic choices and a concise safety learning point.",
      "Scores user submissions in Python with immediate explanation feedback.",
    ],
    outputStructure:
      '{ "question": "...", "options": ["A...", "B...", "C...", "D..."], "correct_answer": "C", "explanation": "...", "learning_point": "..." }',
    exampleContribution:
      "Generates a question specifically about verifying bank KYC inside the official bank app when no URL or OTP was present.",
  },
];

const COLLABORATION_STEPS = [
  {
    step: "01",
    title: "Supervisor receives & validates the message",
    detail: "Checks non-empty text and initializes real-time SSE telemetry.",
  },
  {
    step: "02",
    title: "Agents 01, 02 & 03 analyze independent dimensions",
    detail:
      "Agent 01 inspects psychological manipulation; Agent 02 runs TF-IDF similarity and kill-chain mapping; Agent 03 performs offline technical extraction.",
  },
  {
    step: "03",
    title: "Supervisor collects outputs & isolates errors",
    detail:
      "Captures SUCCESS, FAILED, or SKIPPED status per step without fabricating missing data.",
  },
  {
    step: "04",
    title: "Agent 04 synthesizes evidence into threat risk",
    detail:
      "Weighs confirmed vs possible indicators and documents uncertainties transparently.",
  },
  {
    step: "05",
    title: "Agent 05 generates the awareness quiz",
    detail:
      "Creates a case-grounded multiple-choice question and validates answers deterministically.",
  },
  {
    step: "06",
    title: "Supervisor returns the complete dossier",
    detail:
      "Delivers unified JSON containing all agent outputs, threat assessment, quiz, and agent_status.",
  },
];

function FlowConnector() {
  return (
    <div className="flex flex-col items-center py-0.5" aria-hidden="true">
      <div className="h-4 w-px bg-[#D5DBE7]" />
      <ArrowDown className="h-3.5 w-3.5 text-[#635BFF]" />
    </div>
  );
}

export function AgentIntelligencePage() {
  const [selectedAgent, setSelectedAgent] = useState<AgentSpec | null>(null);

  return (
    <motion.div
      variants={pageTransitionVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="space-y-8"
    >
      <section className="saas-card rounded-2xl p-6 sm:p-8">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#635BFF]">
          Agentic Architecture Guide
        </p>
        <h1 className="font-display mt-2 text-2xl font-extrabold tracking-tight text-[#172033] sm:text-3xl">
          Inside KAVACH-AI Intelligence
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#667085]">
          Discover how five specialized AI agents collaborate to investigate suspicious
          communications. Click any agent card below to inspect its responsibilities, inputs,
          analysis process, and output structure.
        </p>
      </section>

      {/* A. Architecture Overview */}
      <section className="saas-card space-y-4 rounded-2xl p-6">
        <div>
          <h2 className="font-display text-base font-bold text-[#172033]">
            A. Architecture Overview
          </h2>
          <p className="text-xs text-[#667085]">
            End-to-end execution workflow coordinated by the Python Supervisor.
          </p>
        </div>

        <div className="mx-auto flex max-w-3xl flex-col items-center">
          <div className="flex w-full items-center justify-between rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] px-4 py-3 text-xs">
            <span className="inline-flex items-center gap-2 font-mono font-semibold text-[#172033]">
              <FileText className="h-4 w-4 text-[#635BFF]" />
              USER INPUT
            </span>
            <span className="text-[#667085]">Pasted text or uploaded screenshot</span>
          </div>

          <FlowConnector />

          <div className="flex w-full items-center justify-between rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] px-4 py-3 text-xs">
            <span className="inline-flex items-center gap-2 font-mono font-semibold text-[#172033]">
              <ScanText className="h-4 w-4 text-[#3B82F6]" />
              OCR / TEXT EXTRACTION
            </span>
            <span className="text-[#667085]">In-memory RapidOCR + user review</span>
          </div>

          <FlowConnector />

          <div className="flex w-full items-center justify-between rounded-xl border border-[#DFD8FF] bg-[#F1EEFF] px-4 py-3 text-xs">
            <span className="inline-flex items-center gap-2 font-mono font-semibold text-[#635BFF]">
              <Cpu className="h-4 w-4" />
              SUPERVISOR
            </span>
            <span className="font-medium text-[#635BFF]">
              Input validation, sequencing &amp; SSE events
            </span>
          </div>

          <FlowConnector />

          <div className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-3">
            {AGENT_SPECS.slice(0, 3).map((ag) => {
              const Icon = ag.icon;
              return (
                <button
                  key={ag.id}
                  type="button"
                  onClick={() => setSelectedAgent(ag)}
                  className="flex items-center gap-2.5 rounded-xl border border-[#E8EAF0] bg-white p-3 text-left shadow-sm transition hover:border-[#635BFF]/50 hover:bg-[#F9FAFD]"
                >
                  <span className={`rounded-lg border p-1.5 ${ag.accent}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] text-[#667085]">AGENT {ag.number}</p>
                    <p className="truncate text-xs font-semibold text-[#172033]">{ag.name}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <FlowConnector />

          <button
            type="button"
            onClick={() => setSelectedAgent(AGENT_SPECS[3])}
            className="flex w-full items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-left text-xs transition hover:border-amber-300"
          >
            <span className="inline-flex items-center gap-2 font-mono font-semibold text-amber-800">
              <ShieldAlert className="h-4 w-4 text-amber-600" />
              AGENT 04 &mdash; THREAT ASSESSMENT
            </span>
            <span className="text-amber-800/80">Evidence-weighted risk classification</span>
          </button>

          <FlowConnector />

          <button
            type="button"
            onClick={() => setSelectedAgent(AGENT_SPECS[4])}
            className="flex w-full items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-left text-xs transition hover:border-emerald-300"
          >
            <span className="inline-flex items-center gap-2 font-mono font-semibold text-emerald-800">
              <GraduationCap className="h-4 w-4 text-emerald-600" />
              AGENT 05 &mdash; COGNITIVE PROTECTION
            </span>
            <span className="text-emerald-800/80">Grounded awareness quiz</span>
          </button>

          <FlowConnector />

          <div className="flex w-full items-center justify-between rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] px-4 py-3 text-xs">
            <span className="inline-flex items-center gap-2 font-mono font-semibold text-[#172033]">
              <Sparkles className="h-4 w-4 text-[#635BFF]" />
              FINAL INVESTIGATION REPORT
            </span>
            <span className="text-[#667085]">Risk dossier + actionable advice + JSON export</span>
          </div>
        </div>
      </section>

      {/* B. Five Agent Cards */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-base font-bold text-[#172033]">
            B. Five Specialized Agents (Interactive Explorer)
          </h2>
          <p className="text-xs text-[#667085]">
            Click any agent card to open its full technical specification and example contribution.
          </p>
        </div>

        <motion.div
          variants={staggerContainerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
        >
          {AGENT_SPECS.map((agent) => {
            const Icon = agent.icon;
            return (
              <motion.button
                key={agent.id}
                type="button"
                whileHover={{ y: -3 }}
                onClick={() => setSelectedAgent(agent)}
                className="saas-card flex h-full flex-col justify-between rounded-2xl p-5 text-left transition hover:border-[#635BFF]/45 hover:shadow-md"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className={`rounded-xl border p-2.5 ${agent.accent}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
                          AGENT {agent.number}
                        </p>
                        <h3 className="font-display text-sm font-bold text-[#172033]">
                          {agent.name}
                        </h3>
                      </div>
                    </div>
                    <Badge className="border-[#DFD8FF] bg-[#F1EEFF] text-[#635BFF]">
                      Inspect
                    </Badge>
                  </div>

                  <p className="text-xs leading-relaxed text-[#172033]">{agent.purpose}</p>

                  <div className="space-y-1.5 rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-3 text-[11px]">
                    <p>
                      <span className="font-semibold text-[#667085]">Inputs: </span>
                      <span className="text-[#172033]">{agent.inputs}</span>
                    </p>
                    <p>
                      <span className="font-semibold text-[#667085]">Outputs: </span>
                      <span className="text-[#172033]">{agent.outputs}</span>
                    </p>
                    <p>
                      <span className="font-semibold text-[#667085]">Tech: </span>
                      <span className="font-medium text-[#635BFF]">{agent.technologies}</span>
                    </p>
                  </div>
                </div>

                <p className="mt-3 border-t border-[#E8EAF0] pt-3 text-xs text-[#667085]">
                  <span className="font-semibold text-[#172033]">Contribution: </span>
                  {agent.contribution}
                </p>
              </motion.button>
            );
          })}
        </motion.div>
      </section>

      {/* C. How Agents Collaborate */}
      <section className="saas-card space-y-5 rounded-2xl p-6">
        <div>
          <h2 className="font-display text-base font-bold text-[#172033]">
            C. How Agents Collaborate
          </h2>
          <p className="text-xs text-[#667085]">
            Supervised deterministic orchestration with optional LLM enrichment in Agent 01.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {COLLABORATION_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-4"
            >
              <span className="font-mono text-xs font-semibold text-[#635BFF]">
                STEP {item.step}
              </span>
              <h3 className="font-display mt-1 text-sm font-bold text-[#172033]">
                {item.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#667085]">{item.detail}</p>
            </div>
          ))}
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-[#CFE0FF] bg-[#EAF2FF] p-4 text-xs leading-relaxed text-[#172033]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#3B82F6]" />
          <div>
            <p className="font-semibold">
              Implementation Transparency: LLM Reasoning vs. Deterministic Python Checks
            </p>
            <p className="mt-1 text-[#667085]">
              In the current codebase, the five agents are implemented as supervised Python modules
              coordinated sequentially by <code>modules/supervisor.py</code>—not independent
              autonomous LLM loops. <strong className="text-[#172033]">Agent 01</strong>{" "}
              (<code>member1_psychology.py</code>) optionally calls Gemini (
              <code>GEMINI_API_KEY</code> / <code>GOOGLE_API_KEY</code>) or Groq (
              <code>GROQ_API_KEY</code>) when configured and enforces verbatim substring
              validation, falling back deterministically to Python rules if no key is set.
              (OpenRouter is not configured in this codebase.){" "}
              <strong className="text-[#172033]">Agents 02–05</strong> run fully deterministic
              Python and <code>scikit-learn</code> TF-IDF checks locally.
            </p>
          </div>
        </div>
      </section>

      {/* D. Interactive Agent Explorer Modal */}
      <AnimatePresence>
        {selectedAgent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedAgent(null)}
              className="fixed inset-0 bg-slate-900/35 backdrop-blur-[2px]"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="agent-modal-title"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.2 }}
              className="saas-card relative z-10 max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[#E8EAF0] pb-4">
                <div className="flex items-center gap-3">
                  <div className={`rounded-xl border p-2.5 ${selectedAgent.accent}`}>
                    <selectedAgent.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-mono text-xs font-semibold text-[#635BFF]">
                      AGENT {selectedAgent.number} SPECIFICATION
                    </p>
                    <h3
                      id="agent-modal-title"
                      className="font-display text-lg font-bold text-[#172033]"
                    >
                      {selectedAgent.name}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedAgent(null)}
                  aria-label="Close agent details"
                  className="rounded-lg border border-[#E8EAF0] bg-[#F9FAFD] p-1.5 text-[#667085] hover:text-[#172033]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 space-y-4 text-xs">
                <div>
                  <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
                    Responsibilities
                  </h4>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#172033]">
                    {selectedAgent.responsibilities.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-3.5">
                  <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
                    Input Data
                  </h4>
                  <p className="mt-1 text-[#172033]">{selectedAgent.inputs}</p>
                </div>

                <div>
                  <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
                    Analysis Process
                  </h4>
                  <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-[#667085]">
                    {selectedAgent.analysisProcess.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </div>

                <div className="rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] p-3.5">
                  <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
                    Output Structure
                  </h4>
                  <code className="mt-1.5 block break-words text-[#635BFF]">
                    {selectedAgent.outputStructure}
                  </code>
                </div>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                  <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                    Example Contribution
                  </h4>
                  <p className="mt-1 text-[#172033]">{selectedAgent.exampleContribution}</p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
