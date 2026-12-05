import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { cardEntranceVariants } from "../../animations/variants";

interface StatCardProps {
  label: string;
  value: string | number;
  sublabel: string;
  icon: LucideIcon;
  accentClass?: string;
}

export function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  accentClass = "text-[#635BFF] border-[#DFD8FF] bg-[#F1EEFF]",
}: StatCardProps) {
  return (
    <motion.div
      variants={cardEntranceVariants}
      whileHover={{ y: -2 }}
      className="saas-card rounded-2xl p-5 transition-shadow hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#667085]">{label}</p>
          <p className="font-display mt-2 text-2xl font-bold tabular-nums tracking-tight text-[#172033]">
            {value}
          </p>
          <p className="mt-1 text-xs text-[#667085]">{sublabel}</p>
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${accentClass}`}
        >
          <Icon className="h-4.5 w-4.5" />
        </div>
      </div>
    </motion.div>
  );
}
