import { Building2, CalendarClock, IndianRupee, ReceiptText, Store } from "lucide-react";
import type { ThreatAssessmentResult } from "../../types/api";

interface RoutineTransactionCardProps {
  threat?: ThreatAssessmentResult;
}

export function RoutineTransactionCard({ threat }: RoutineTransactionCardProps) {
  if (!threat || threat.risk_level !== "LOW RISK" || !threat.is_routine_transaction) {
    return null;
  }

  const details = threat.transaction_details ?? {};
  const detailItems = [
    { label: "Bank Name", value: details.bank_name, icon: Building2 },
    { label: "Transaction Amount", value: details.transaction_amount, icon: IndianRupee },
    { label: "Merchant Name", value: details.merchant_name, icon: Store },
    { label: "Transaction Date", value: details.transaction_date, icon: CalendarClock },
  ].filter((item) => Boolean(item.value && item.value.trim()));

  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-200 bg-white text-emerald-700 shadow-xs">
          <ReceiptText className="h-4.5 w-4.5" />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="font-display text-sm font-bold text-emerald-900">
            Routine Transaction Notification
          </h3>
          <p className="text-sm leading-relaxed text-emerald-950/85">
            This message appears to be a normal bank transaction confirmation. No significant scam
            indicators were detected.
          </p>
        </div>
      </div>

      {detailItems.length > 0 && (
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {detailItems.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="rounded-lg border border-emerald-200/80 bg-white/90 px-3.5 py-2.5"
              >
                <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-emerald-800/75">
                  <Icon className="h-3.5 w-3.5 text-emerald-600" />
                  <span>{item.label}</span>
                </div>
                <p className="mt-1 truncate text-sm font-semibold text-[#172033]" title={item.value ?? ""}>
                  {item.value}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
