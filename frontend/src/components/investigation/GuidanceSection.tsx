import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import {
  Ban,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  Flag,
  Globe,
  Link2Off,
  Lock,
  Phone,
  ShieldCheck,
  UserX,
} from "lucide-react";
import type { FullAnalysisResponse } from "../../types/api";
import { buildThreatNarrative, type GuidanceItem } from "../../utils/investigationSummary";

const ICON_MAP: Record<GuidanceItem["iconKey"], LucideIcon> = {
  shield: ShieldCheck,
  phone: Phone,
  globe: Globe,
  file: FileText,
  flag: Flag,
  lock: Lock,
  link: Link2Off,
  creditCard: CreditCard,
  download: Download,
  userX: UserX,
};

export function GuidanceSection({ report }: { report: FullAnalysisResponse }) {
  const { whatToDo, whatToAvoid } = buildThreatNarrative(report);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* SECTION 5: WHAT YOU SHOULD DO */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="saas-card space-y-4 rounded-2xl border-emerald-200 p-6"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-4.5 w-4.5" />
          </div>
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-emerald-700">
              Safe Action Plan
            </p>
            <h2 className="font-display text-base font-bold text-[#172033]">
              What You Should Do
            </h2>
          </div>
        </div>

        <div className="space-y-3">
          {whatToDo.map((item, idx) => {
            const Icon = ICON_MAP[item.iconKey] ?? ShieldCheck;
            return (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/55 p-3.5"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-emerald-200 bg-white font-mono text-xs font-bold text-emerald-700">
                  {idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <Icon className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                    <h3 className="text-sm font-semibold text-[#172033]">{item.title}</h3>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#667085]">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </motion.section>

      {/* SECTION 6: WHAT YOU SHOULD NOT DO */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24 }}
        className="saas-card space-y-4 rounded-2xl border-red-200 p-6"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-700">
            <Ban className="h-4.5 w-4.5" />
          </div>
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-red-700">
              Critical Precautions
            </p>
            <h2 className="font-display text-base font-bold text-[#172033]">
              What You Should Avoid
            </h2>
          </div>
        </div>

        <div className="space-y-3">
          {whatToAvoid.map((item) => {
            const Icon = ICON_MAP[item.iconKey] ?? Ban;
            return (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-xl border border-red-200/80 bg-red-50/55 p-3.5"
              >
                <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-red-200 bg-white text-red-700">
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-[#172033]">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#667085]">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </motion.section>
    </div>
  );
}
