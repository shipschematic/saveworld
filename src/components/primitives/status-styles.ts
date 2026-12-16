import type { ImpactVerificationStatus } from "../../domain";
import type { TrustClassification } from "../../domain";

/**
 * Unified status tones (ticket 37). One semantic tone map is the single
 * source for badge colour everywhere: trust badges, verification
 * badges, and soft freshness/sample badges on adopted pages all derive
 * their classes from here. Tone values are the design tokens defined
 * in src/index.css, which reuse the palette values already in use, so
 * text contrast is unchanged from the previous per-component maps.
 */
export type StatusTone =
  "verified" | "attention" | "neutral" | "stale" | "expired";

export type StatusBadgeVariant = "bordered" | "soft";

const BORDERED_TONES: Record<StatusTone, string> = {
  verified: "border-verified-border bg-verified-bg text-verified-text",
  attention: "border-attention-border bg-attention-bg text-attention-text",
  neutral: "border-neutral-border bg-neutral-bg text-neutral-text",
  stale: "border-stale-border bg-stale-bg text-stale-text",
  expired: "border-expired-border bg-expired-bg text-expired-text",
};

const SOFT_TONES: Record<StatusTone, string> = {
  verified: "bg-verified-bg text-verified-text",
  attention: "bg-attention-bg text-attention-text",
  neutral: "bg-neutral-bg text-neutral-text",
  stale: "bg-stale-bg text-stale-text",
  expired: "bg-expired-bg text-expired-text",
};

const SIZE_CLASSES: Record<"sm" | "xs", string> = {
  sm: "px-3 py-1 text-sm font-semibold",
  xs: "px-2.5 py-0.5 text-xs font-bold tracking-wide",
};

/** Full badge class string for a tone, on the shared pill geometry. */
export function statusBadgeClass(
  tone: StatusTone,
  variant: StatusBadgeVariant = "bordered",
  size: "sm" | "xs" = "sm"
): string {
  const toneClass =
    variant === "soft" ? SOFT_TONES[tone] : BORDERED_TONES[tone];
  return [
    "inline-flex items-center rounded-full",
    variant === "soft" ? null : "border",
    SIZE_CLASSES[size],
    toneClass,
  ]
    .filter(Boolean)
    .join(" ");
}

/** Trust classification → tone. Trust says nothing about crisis relevance. */
export function trustTone(classification: TrustClassification): StatusTone {
  switch (classification) {
    case "VERIFIED":
      return "verified";
    case "REVIEWED":
      return "attention";
    case "UNVERIFIED":
      return "neutral";
  }
}

/** Impact verification status → tone. */
export function verificationTone(status: ImpactVerificationStatus): StatusTone {
  switch (status) {
    case "independently-verified":
      return "verified";
    case "organization-reported":
      return "attention";
    case "unverified":
      return "neutral";
  }
}
