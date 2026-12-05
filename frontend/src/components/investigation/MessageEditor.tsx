import { Eraser, Search, Sparkles } from "lucide-react";

export const EXAMPLE_MESSAGES = [
  {
    label: "Bank KYC Scam",
    text: "Your bank account will be blocked today. Verify your KYC immediately.",
  },
  {
    label: "Phishing URL",
    text: "Alert: Unusual activity detected on your card. Click http://bit.ly/verify-secure-bank immediately to sign in to your account.",
  },
  {
    label: "Lottery Fee Scam",
    text: "Congratulations! You won a lottery. Pay a processing fee to receive your prize.",
  },
  {
    label: "Genuine Notification",
    text: "Your bank transaction of Rs. 500 was successful.",
  },
];

interface MessageEditorProps {
  value: string;
  onChange: (val: string) => void;
  onAnalyze: () => void;
  disabled?: boolean;
  submitLabel?: string;
}

export function MessageEditor({
  value,
  onChange,
  onAnalyze,
  disabled = false,
  submitLabel = "Analyze Message",
}: MessageEditorProps) {
  const charCount = value.length;
  const trimmedEmpty = !value.trim();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#667085]">
          <Sparkles className="h-3.5 w-3.5 text-[#635BFF]" />
          Try an example message:
        </span>
        <div className="flex flex-wrap gap-1.5">
          {EXAMPLE_MESSAGES.map((example) => (
            <button
              key={example.label}
              type="button"
              disabled={disabled}
              onClick={() => onChange(example.text)}
              className="rounded-lg border border-[#E8EAF0] bg-[#F9FAFD] px-2.5 py-1 text-xs font-medium text-[#172033] transition hover:border-[#DFD8FF] hover:bg-[#F1EEFF] hover:text-[#635BFF] disabled:opacity-50"
            >
              {example.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="investigation-message-input" className="sr-only">
          Suspicious message text
        </label>
        <textarea
          id="investigation-message-input"
          rows={6}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Paste the SMS, WhatsApp, email, or chat message you want KAVACH-AI to investigate..."
          className="w-full resize-y rounded-xl border border-[#E8EAF0] bg-[#F9FAFD] px-4 py-3 text-sm leading-relaxed text-[#172033] placeholder:text-[#8A94A6] transition focus:border-[#635BFF] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#635BFF]/10 disabled:opacity-60"
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-xs tabular-nums text-[#667085]">
            {charCount.toLocaleString()} character{charCount === 1 ? "" : "s"}
          </span>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={disabled || charCount === 0}
              onClick={() => onChange("")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8EAF0] bg-white px-3.5 py-2 text-xs font-semibold text-[#667085] transition hover:border-slate-300 hover:text-[#172033] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Eraser className="h-3.5 w-3.5" />
              Clear
            </button>
            <button
              type="button"
              disabled={disabled || trimmedEmpty}
              onClick={onAnalyze}
              className="inline-flex items-center gap-2 rounded-xl bg-[#635BFF] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#5249F5] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Search className="h-4 w-4" />
              {submitLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
