import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowDown,
  Brain,
  Cpu,
  FileText,
  GraduationCap,
  Link2,
  Radar,
  ScanText,
  ShieldAlert,
} from "lucide-react";
import { pageTransitionVariants } from "../animations/variants";

interface ArchNode {
  id: string;
  label: string;
  subtitle: string;
  purpose: string;
  inputs: string;
  outputs: string;
  responsibilities: string[];
  technologies: string;
}

const ARCH_NODES: Record<string, ArchNode> = {
  input: {
    id: "input",
    label: "USER INPUT",
    subtitle: "Pasted message text or screenshot upload",
    purpose: "Collect suspicious communication text or screenshot evidence safely from the analyst.",
    inputs: "Raw UTF-8 message string or PNG/JPG/WEBP/BMP/TIFF image file (max 10 MB).",
    outputs: "Validated text string forwarded to the Supervisor or image bytes routed to OCR.",
    responsibilities: [
      "Validate non-empty text and image size/MIME constraints.",
      "Warn users never to submit passwords, OTPs, or secrets.",
    ],
    technologies: "React, TypeScript, FastAPI Request Validation",
  },
  ocr: {
    id: "ocr",
    label: "OCR / TEXT EXTRACTION",
    subtitle: "In-memory extraction & human review",
    purpose: "Convert uploaded communication screenshots into editable text without persisting files.",
    inputs: "In-memory image bytes via multipart/form-data POST /api/ocr.",
    outputs: "Extracted text lines, line count, and average OCR confidence.",
    responsibilities: [
      "Normalize EXIF orientation and decode image strictly in memory.",
      "Allow human review and correction prior to pipeline execution.",
    ],
    technologies: "Pillow (PIL), NumPy, RapidOCR (ONNX Runtime)",
  },
  supervisor: {
    id: "supervisor",
    label: "SUPERVISOR",
    subtitle: "Pipeline orchestration & SSE event telemetry",
    purpose: "Coordinate the deterministic execution order and isolate per-agent failures.",
    inputs: "Raw message string from POST /api/analyze or POST /api/analyze/stream.",
    outputs: "Unified FullAnalysisResponse JSON + live agent_status and SSE events.",
    responsibilities: [
      "Validate input and dispatch Agents 01, 02, and 03.",
      "Stream real start/complete/fail events and preserve partial outputs on errors.",
    ],
    technologies: "Python (modules/supervisor.py, modules/integration.py), FastAPI SSE",
  },
  agent1: {
    id: "agent1",
    label: "AGENT 01 — PSYCHOLOGICAL INTELLIGENCE",
    subtitle: "Manipulation tactic detection",
    purpose: "Detect emotional and cognitive manipulation tactics using exact phrase grounding.",
    inputs: "Message text string.",
    outputs: "risk_level, summary, verbatim manipulation_spans, and verification_steps.",
    responsibilities: [
      "Classify Fear, Urgency, Greed, False Authority, Social Pressure, and Intimidation.",
      "Drop any LLM-suggested span not verbatim in the input text.",
    ],
    technologies: "Python rule patterns + optional Gemini / Groq LLM via env vars",
  },
  agent2: {
    id: "agent2",
    label: "AGENT 02 — SCAM INTELLIGENCE",
    subtitle: "TF-IDF similarity & 4-stage kill chain",
    purpose: "Compare text against synthetic scam templates and map kill-chain stages.",
    inputs: "Message text string and data/scam_patterns.json (24 patterns).",
    outputs: "Top similarity matches (>= 0.25) and 4-stage kill-chain breakdown.",
    responsibilities: [
      "Report lexical resemblance honestly without claiming proof of fraud.",
      "Distinguish generic KYC prompts (POSSIBLE) from explicit credential requests (DETECTED).",
    ],
    technologies: "scikit-learn TfidfVectorizer, cosine_similarity, regex stage rules",
  },
  agent3: {
    id: "agent3",
    label: "AGENT 03 — EVIDENCE VERIFICATION",
    subtitle: "Safe offline technical indicator checks",
    purpose: "Extract and structurally inspect URLs, domains, phone numbers, and emails.",
    inputs: "Message text string.",
    outputs: "Extracted indicators, structural findings, overall_status, and limitations.",
    responsibilities: [
      "Inspect transport, URL shorteners, IP hosts, punycode, and free-webmail mismatches.",
      "Never visit suspicious links or fabricate external reputation lookups.",
    ],
    technologies: "Python regex, urllib.parse, ipaddress",
  },
  agent4: {
    id: "agent4",
    label: "AGENT 04 — THREAT ASSESSMENT",
    subtitle: "Evidence-weighted risk synthesis",
    purpose: "Combine outputs from Agents 01–03 into a calibrated risk level and uncertainty report.",
    inputs: "Outputs from psychology, intelligence, kill_chain, and verification.",
    outputs: "risk_level, supporting_evidence, confidence, uncertainties, and recommended_actions.",
    responsibilities: [
      "Weigh direct evidence quality rather than counting warning flags.",
      "Surface missing or conflicting evidence and allow genuine messages to receive LOW RISK.",
    ],
    technologies: "Python evidence-synthesis rules (agents/member4_threat.py)",
  },
  agent5: {
    id: "agent5",
    label: "AGENT 05 — COGNITIVE PROTECTION",
    subtitle: "Grounded quiz generation & Python validation",
    purpose: "Reinforce user cyber instincts using a question anchored in actual findings.",
    inputs: "Message text + threat_assessment, psychology, intelligence, and verification.",
    outputs: "Quiz payload (question, 4 options, correct_answer, explanation, learning_point).",
    responsibilities: [
      "Never reference OTPs or URLs absent from the investigated message.",
      "Validate answers deterministically in Python via /api/quiz/validate.",
    ],
    technologies: "Python deterministic generator & validator (agents/member5_cognitive.py)",
  },
  output: {
    id: "output",
    label: "THREAT REPORT + COGNITIVE QUIZ",
    subtitle: "Intelligence dossier, JSON export & interactive training",
    purpose: "Deliver transparent, actionable findings and cognitive defense to the user.",
    inputs: "FullAnalysisResponse + QuizValidationResult.",
    outputs: "Interactive ThreatReport, downloadable JSON report, and quiz feedback.",
    responsibilities: [
      "Present evidence, uncertainties, and offline verification caveats clearly.",
      "Store session records strictly in browser memory when persistence is disabled.",
    ],
    technologies: "React, TypeScript, Tailwind CSS, Framer Motion, Recharts",
  },
};

function AnimatedFlowArrow() {
  return (
    <div className="relative flex flex-col items-center py-0.5" aria-hidden="true">
      <motion.div
        className="h-4 w-px bg-gradient-to-b from-cyan-400/70 to-slate-700"
        animate={{ opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 1.8, repeat: Infinity }}
      />
      <ArrowDown className="h-3.5 w-3.5 text-cyan-400/80" />
    </div>
  );
}

export function ArchitecturePage() {
  const [selectedId, setSelectedId] = useState<string>("supervisor");
  const activeNode = ARCH_NODES[selectedId] ?? ARCH_NODES.supervisor;

  const nodeClass = (id: string) =>
    `w-full rounded-xl border p-3.5 text-left transition ${
      selectedId === id
        ? "border-cyan-400/75 bg-cyan-500/10 shadow-[0_0_24px_rgba(34,211,238,0.12)]"
        : "border-slate-800 bg-slate-950/75 hover:border-slate-700"
    }`;

  return (
    <motion.div
      variants={pageTransitionVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="space-y-6"
    >
      <section className="glass-panel rounded-2xl p-6">
        <h1 className="text-xl font-bold text-slate-50 sm:text-2xl">
          KAVACH-AI System Architecture
        </h1>
        <p className="mt-1.5 text-sm text-slate-300">
          Select any stage or agent below to inspect its exact inputs, outputs, responsibilities,
          and underlying implementation technologies. Agents execute as specialized Python modules
          coordinated by the Supervisor—not independent autonomous LLMs.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Interactive Pipeline Flow */}
        <div className="command-surface flex flex-col items-center rounded-2xl p-5 lg:col-span-7">
          <button type="button" onClick={() => setSelectedId("input")} className={nodeClass("input")}>
            <div className="flex items-center gap-2.5">
              <FileText className="h-4 w-4 text-cyan-400" />
              <span className="font-mono text-xs font-semibold text-slate-100">USER INPUT</span>
            </div>
            <p className="mt-1 text-xs text-slate-400">Pasted text or screenshot upload</p>
          </button>

          <AnimatedFlowArrow />

          <button type="button" onClick={() => setSelectedId("ocr")} className={nodeClass("ocr")}>
            <div className="flex items-center gap-2.5">
              <ScanText className="h-4 w-4 text-violet-400" />
              <span className="font-mono text-xs font-semibold text-slate-100">
                OCR / TEXT EXTRACTION
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              In-memory RapidOCR extraction &amp; human text confirmation
            </p>
          </button>

          <AnimatedFlowArrow />

          <button
            type="button"
            onClick={() => setSelectedId("supervisor")}
            className={nodeClass("supervisor")}
          >
            <div className="flex items-center gap-2.5">
              <Cpu className="h-4 w-4 text-cyan-400" />
              <span className="font-mono text-xs font-semibold text-slate-100">SUPERVISOR</span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Sequential orchestration, failure isolation &amp; SSE lifecycle streaming
            </p>
          </button>

          <AnimatedFlowArrow />

          <div className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setSelectedId("agent1")}
              className={nodeClass("agent1")}
            >
              <Brain className="h-4 w-4 text-violet-400" />
              <p className="mt-2 font-mono text-xs font-semibold text-slate-100">AGENT 01</p>
              <p className="text-[11px] text-slate-400">Psychological Intel</p>
            </button>
            <button
              type="button"
              onClick={() => setSelectedId("agent2")}
              className={nodeClass("agent2")}
            >
              <Radar className="h-4 w-4 text-cyan-400" />
              <p className="mt-2 font-mono text-xs font-semibold text-slate-100">AGENT 02</p>
              <p className="text-[11px] text-slate-400">Scam &amp; Kill Chain</p>
            </button>
            <button
              type="button"
              onClick={() => setSelectedId("agent3")}
              className={nodeClass("agent3")}
            >
              <Link2 className="h-4 w-4 text-blue-400" />
              <p className="mt-2 font-mono text-xs font-semibold text-slate-100">AGENT 03</p>
              <p className="text-[11px] text-slate-400">Evidence Verification</p>
            </button>
          </div>

          <AnimatedFlowArrow />

          <button
            type="button"
            onClick={() => setSelectedId("agent4")}
            className={nodeClass("agent4")}
          >
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="h-4 w-4 text-amber-400" />
              <span className="font-mono text-xs font-semibold text-slate-100">
                AGENT 04 &mdash; THREAT ASSESSMENT
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Evidence-weighted synthesis across Agents 01, 02, and 03
            </p>
          </button>

          <AnimatedFlowArrow />

          <button
            type="button"
            onClick={() => setSelectedId("agent5")}
            className={nodeClass("agent5")}
          >
            <div className="flex items-center gap-2.5">
              <GraduationCap className="h-4 w-4 text-emerald-400" />
              <span className="font-mono text-xs font-semibold text-slate-100">
                AGENT 05 &mdash; COGNITIVE PROTECTION
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Contextual awareness quiz &amp; deterministic Python validation
            </p>
          </button>

          <AnimatedFlowArrow />

          <button
            type="button"
            onClick={() => setSelectedId("output")}
            className={nodeClass("output")}
          >
            <p className="font-mono text-xs font-semibold text-emerald-300">
              THREAT REPORT + COGNITIVE QUIZ
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Intelligence dossier, JSON export &amp; cyber awareness feedback
            </p>
          </button>
        </div>

        {/* Selected Node Details */}
        <motion.div
          key={activeNode.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="glass-panel h-fit space-y-4 rounded-2xl p-6 lg:col-span-5"
        >
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-cyan-400">
              Node Specification
            </p>
            <h2 className="mt-1 text-lg font-bold text-slate-100">{activeNode.label}</h2>
            <p className="text-xs text-slate-400">{activeNode.subtitle}</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Purpose
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-200">{activeNode.purpose}</p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Inputs
              </p>
              <p className="mt-1 text-xs text-slate-300">{activeNode.inputs}</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Outputs
              </p>
              <p className="mt-1 text-xs text-slate-300">{activeNode.outputs}</p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Responsibilities
            </p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-300">
              {activeNode.responsibilities.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Technologies Used
            </p>
            <code className="mt-1 block text-xs text-cyan-300">{activeNode.technologies}</code>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
