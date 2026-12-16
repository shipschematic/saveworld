import type { SourceType } from "../../domain";
import {
  bodyTextClass,
  cautionClass,
  inlineLinkClass as sharedInlineLinkClass,
  leadTextClass,
  pageTitleClass,
  sectionTitleClass,
} from "../../components/primitives/typography";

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

export const pageHeadingClass = pageTitleClass;
export const sectionHeadingClass = sectionTitleClass;
export const bodyClass = bodyTextClass;
export const leadClass = leadTextClass;
export const inlineLinkClass = sharedInlineLinkClass;
export const sampleNoticeClass = `mt-6 max-w-prose ${cautionClass}`;
