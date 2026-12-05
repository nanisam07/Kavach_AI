import React from "react";
import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { cardEntranceVariants } from "../../animations/variants";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <motion.div
      variants={cardEntranceVariants}
      initial="hidden"
      animate="visible"
      className="saas-card flex flex-col items-center justify-center rounded-2xl px-6 py-12 text-center"
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#DFD8FF] bg-[#F1EEFF] text-[#635BFF]">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="font-display text-base font-bold text-[#172033]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[#667085]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </motion.div>
  );
}
