/**
 * Shared typography, button, card and caution class strings built on
 * the semantic tokens in src/index.css (ticket 37). Adopted pages use
 * these instead of per-page literal heading classes, so identical
 * semantic roles look identical everywhere. Values reuse the sizes,
 * weights and palette already in use; headings move to the display
 * serif token to establish the editorial hierarchy.
 */

export const pageTitleClass =
  "font-display text-4xl font-extrabold tracking-tight text-ink";
export const heroTitleClass =
  "font-display text-5xl font-extrabold tracking-tight text-ink";
export const sectionTitleClass =
  "scroll-mt-24 font-display text-2xl font-bold text-ink-soft";
export const subsectionTitleClass = "font-display text-3xl font-bold text-ink";
export const leadTextClass = "mt-4 max-w-prose text-lg text-body";
export const bodyTextClass = "mt-3 max-w-prose text-base text-body";
export const inlineLinkClass =
  "font-semibold text-primary-deep underline underline-offset-2 hover:underline";

/** The one caution/sample-note treatment, everywhere it appears. */
export const cautionClass =
  "rounded-md border border-caution-border bg-caution-bg px-4 py-3 text-base text-caution-text";

export const primaryButtonClass =
  "inline-flex min-h-11 items-center rounded-md bg-primary px-5 py-2 font-semibold text-on-primary hover:bg-primary-deep focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary";
export const secondaryButtonClass =
  "inline-flex min-h-11 items-center rounded-md border border-line-strong bg-surface px-5 py-2 font-semibold text-ink hover:bg-neutral-bg focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary";

export const cardClass =
  "rounded-card border border-line bg-surface p-5 shadow-card";
export const factTextClass = "mt-1 text-sm text-body";
export const staleTextClass =
  "mt-2 max-w-prose text-sm font-semibold text-attention-text";
