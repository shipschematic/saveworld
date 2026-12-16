/**
 * Shared typography and surface classes.
 *
 * The scale is semantic and ordered: page > section > subsection. Display
 * sizes are defined once in `src/index.css` (@theme --text-display-*), so a
 * heading style here never re-invents a size.
 */

export const eyebrowClass = "eyebrow flex items-center gap-2";

export const heroTitleClass =
  "font-display text-display-xl font-medium tracking-tight text-ink sm:text-display-2xl";

export const pageTitleClass =
  "font-display text-display-lg font-medium text-ink";

export const sectionTitleClass =
  "scroll-mt-28 font-display text-display-sm font-medium text-ink";

export const subsectionTitleClass =
  "font-display text-display-xs font-medium text-ink-soft";

export const leadTextClass =
  "mt-5 max-w-[52ch] text-lg leading-relaxed text-body";

export const bodyTextClass = "mt-3 max-w-prose text-base text-body";

export const metaTextClass = "text-sm text-muted";

export const dataTextClass = "data-num text-sm text-ink";

export const kpiTextClass =
  "data-num text-display-sm font-medium tracking-tight text-ink";

export const inlineLinkClass =
  "font-medium text-primary-deep underline decoration-line-strong decoration-1 underline-offset-4 transition-colors hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

export const cautionClass =
  "rounded-card border border-caution-border bg-caution-bg px-4 py-3 text-sm leading-relaxed text-caution-text";

export const primaryButtonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-surface transition-colors hover:bg-ink-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

export const secondaryButtonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line-strong bg-transparent px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

export const cardClass =
  "rounded-card border border-line bg-surface-raised p-5 shadow-card";

export const factTextClass = "mt-1 text-sm text-body";

export const staleTextClass =
  "mt-2 max-w-prose text-sm font-medium text-attention-text";

export const hairlineListClass = "divide-y divide-line";
