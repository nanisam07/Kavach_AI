import { motion } from "framer-motion";
import { ArrowRight, BrainCircuit, FileInput, GraduationCap, Radar, ShieldCheck } from "lucide-react";
import { cardEntranceVariants, staggerContainerVariants } from "../../animations/variants";

const STAGES = [
  {
    step: "01",
    title: "Input",
    description: "Paste suspicious text or upload a screenshot for in-memory OCR review.",
    icon: FileInput,
  },
  {
    step: "02",
    title: "Intelligence Analysis",
    description: "Agents 1 & 2 inspect manipulation tactics, pattern resemblance, and kill chain.",
    icon: BrainCircuit,
  },
  {
    step: "03",
    title: "Evidence Verification",
    description: "Agent 3 extracts URLs, domains, phones, and emails for safe structural checks.",
    icon: Radar,
  },
  {
    step: "04",
    title: "Threat Assessment",
    description: "Agent 4 weighs confirmed evidence and uncertainties into a calibrated risk level.",
    icon: ShieldCheck,
  },
  {
    step: "05",
    title: "Cognitive Protection",
    description: "Agent 5 generates a grounded awareness challenge validated in Python.",
    icon: GraduationCap,
  },
];

export function WorkflowTimeline() {
  return (
    <motion.div
      variants={staggerContainerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.2 }}
      className="grid grid-cols-1 gap-3.5 md:grid-cols-5"
    >
      {STAGES.map((stage, idx) => {
        const Icon = stage.icon;
        return (
          <motion.div
            key={stage.step}
            variants={cardEntranceVariants}
            className="saas-card flex flex-col justify-between rounded-2xl p-4"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-[#635BFF]">
                  STEP {stage.step}
                </span>
                <div className="rounded-lg bg-[#EAF2FF] p-1.5 text-[#3B82F6]">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <h4 className="font-display mt-3 text-sm font-bold text-[#172033]">
                {stage.title}
              </h4>
              <p className="mt-1.5 text-xs leading-relaxed text-[#667085]">{stage.description}</p>
            </div>
            {idx < STAGES.length - 1 && (
              <div className="mt-3 hidden items-center justify-end text-slate-300 md:flex">
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
            )}
          </motion.div>
        );
      })}
    </motion.div>
  );
}
