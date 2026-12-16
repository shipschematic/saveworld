import type { SourceType } from "../../domain";

/** Human labels for source categories (spec §4.6 Source.sourceType). */
const SOURCE_TYPE_LABELS: Record<SourceType, string> = {
  "official-report": "Official report",
  intergovernmental: "Intergovernmental",
  "humanitarian-organization": "Humanitarian organization",
  government: "Government",
  "independent-reporting": "Independent reporting",
  academic: "Academic",
  "platform-editorial": "Platform editorial",
};

export function sourceTypeLabel(value: SourceType): string {
  return SOURCE_TYPE_LABELS[value];
}

export const pageHeadingClass =
  "text-4xl font-extrabold tracking-tight text-slate-950";
export const sectionHeadingClass = "text-2xl font-bold text-slate-900";
export const bodyClass = "mt-3 max-w-prose text-base text-slate-700";
export const leadClass = "mt-4 max-w-prose text-lg text-slate-700";
export const inlineLinkClass =
  "font-semibold text-teal-900 underline underline-offset-2 hover:underline";
export const sampleNoticeClass =
  "mt-6 max-w-prose rounded-md border border-amber-700 bg-amber-50 px-4 py-3 text-base text-amber-950";
