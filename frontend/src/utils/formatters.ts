import type {
  FullAnalysisResponse,
  KillChainStatus,
  ThreatRiskLevel,
  VerificationStatus,
} from "../types/api";

export interface RiskTheme {
  label: string;
  badgeClass: string;
  borderClass: string;
  surfaceClass: string;
  textClass: string;
  barColor: string;
}

export function getRiskTheme(level?: ThreatRiskLevel | string): RiskTheme {
  switch (level) {
    case "HIGH RISK":
      return {
        label: "HIGH RISK",
        badgeClass: "bg-red-50 text-red-700 border-red-200",
        borderClass: "border-red-200",
        surfaceClass: "bg-red-50/70",
        textClass: "text-red-700",
        barColor: "#DC2626",
      };
    case "MEDIUM RISK":
      return {
        label: "MEDIUM RISK",
        badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
        borderClass: "border-amber-200",
        surfaceClass: "bg-amber-50/70",
        textClass: "text-amber-700",
        barColor: "#D97706",
      };
    case "LOW RISK":
      return {
        label: "LOW RISK",
        badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
        borderClass: "border-emerald-200",
        surfaceClass: "bg-emerald-50/70",
        textClass: "text-emerald-700",
        barColor: "#059669",
      };
    default:
      return {
        label: level || "INSUFFICIENT EVIDENCE",
        badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
        borderClass: "border-slate-200",
        surfaceClass: "bg-slate-50",
        textClass: "text-slate-700",
        barColor: "#64748B",
      };
  }
}

export function getKillChainStatusStyle(status: KillChainStatus): string {
  switch (status) {
    case "DETECTED":
      return "bg-red-50 text-red-700 border-red-200";
    case "POSSIBLE":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "UNKNOWN":
      return "bg-slate-100 text-slate-600 border-slate-200";
    case "NOT_DETECTED":
    default:
      return "bg-slate-50 text-slate-500 border-slate-200";
  }
}

export function getVerificationStatusStyle(status?: VerificationStatus): string {
  switch (status) {
    case "VERIFIED_SUSPICIOUS":
      return "bg-red-50 text-red-700 border-red-200";
    case "POTENTIALLY_SUSPICIOUS":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "NO_SUSPICIOUS_EVIDENCE_FOUND":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "UNABLE_TO_VERIFY":
    default:
      return "bg-slate-100 text-slate-600 border-slate-200";
  }
}

export function formatConfidencePercent(value?: number): string {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return "N/A";
  }
  return `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`;
}

export function formatTimestamp(isoString: string): string {
  try {
    return new Date(isoString).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return isoString;
  }
}

export function downloadInvestigationJson(report: FullAnalysisResponse, recordId?: string): void {
  const payload = JSON.stringify(report, null, 2);
  const blob = new Blob([payload], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  anchor.href = url;
  anchor.download = `kavach-ai-report-${recordId ? recordId.slice(0, 8) : stamp}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export interface TextSegment {
  text: string;
  highlighted: boolean;
  category?: string;
}

export function buildHighlightedSegments(
  sourceText: string,
  spans: Array<{ text: string; category: string }>
): TextSegment[] {
  if (!sourceText) return [];
  if (!spans || spans.length === 0) return [{ text: sourceText, highlighted: false }];

  const lower = sourceText.toLowerCase();
  const ranges: Array<{ start: number; end: number; category: string }> = [];

  for (const span of spans) {
    if (!span.text) continue;
    const idx = lower.indexOf(span.text.toLowerCase());
    if (idx !== -1) {
      ranges.push({ start: idx, end: idx + span.text.length, category: span.category });
    }
  }

  ranges.sort((a, b) => a.start - b.start);

  const nonOverlapping: typeof ranges = [];
  for (const r of ranges) {
    const last = nonOverlapping[nonOverlapping.length - 1];
    if (!last || r.start >= last.end) {
      nonOverlapping.push(r);
    }
  }

  if (nonOverlapping.length === 0) {
    return [{ text: sourceText, highlighted: false }];
  }

  const segments: TextSegment[] = [];
  let cursor = 0;
  for (const r of nonOverlapping) {
    if (r.start > cursor) {
      segments.push({ text: sourceText.slice(cursor, r.start), highlighted: false });
    }
    segments.push({
      text: sourceText.slice(r.start, r.end),
      highlighted: true,
      category: r.category,
    });
    cursor = r.end;
  }
  if (cursor < sourceText.length) {
    segments.push({ text: sourceText.slice(cursor), highlighted: false });
  }
  return segments;
}
