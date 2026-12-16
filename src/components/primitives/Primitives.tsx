import type { CSSProperties, ReactNode } from "react";
import {
  statusBadgeClass,
  type StatusBadgeVariant,
  type StatusTone,
} from "./status-styles";
import { cautionClass, inlineLinkClass } from "./typography";

/**
 * Shared visual primitives (ticket 37). APIs are backward-compatible:
 * existing callers of TrustBadge/VerificationBadge/SampleDataNote keep
 * the same rendered text and roles; only the styling source moved to
 * the unified tokens.
 */

/** Caution/sample note. Identical styling on every surface. */
export function CautionNote({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p role="note" className={`${cautionClass} ${className ?? ""}`.trim()}>
      {children}
    </p>
  );
}

/** Status/trust/verification badge on the unified tone map. */
export function StatusBadge({
  tone,
  variant = "bordered",
  size = "sm",
  className,
  children,
}: {
  tone: StatusTone;
  variant?: StatusBadgeVariant;
  size?: "sm" | "xs";
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`${statusBadgeClass(tone, variant, size)} ${className ?? ""}`.trim()}
    >
      {children}
    </span>
  );
}

export type ContentsNavItem = { id: string; label: string };

/**
 * In-page contents navigation for long pages. Plain fragment links:
 * no routing state changes, so URL/filter state and history behaviour
 * on the page are untouched.
 */
export function ContentsNav({
  items,
  className,
}: {
  items: ContentsNavItem[];
  className?: string;
}) {
  if (items.length === 0) return null;
  return (
    <nav
      aria-label="On this page"
      className={`mt-section rounded-card border border-line bg-surface p-5 ${className ?? ""}`.trim()}
    >
      <h2 className="text-lg font-bold text-ink-soft">On this page</h2>
      <ol className="mt-3 list-disc space-y-1 pl-6 text-base">
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              className={`${inlineLinkClass} inline-flex min-h-11 items-center`}
            >
              {item.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/**
 * Opt-in entrance reveal. Pure CSS (see index.css `[data-reveal]`): the
 * animation runs on mount and is disabled entirely under reduced motion, so
 * content is never hidden behind JavaScript. `index` staggers siblings.
 */
export function Reveal({
  children,
  index = 0,
  className,
}: {
  children: ReactNode;
  index?: number;
  className?: string;
}) {
  return (
    <div
      data-reveal=""
      className={className}
      style={{ "--reveal-i": index } as CSSProperties}
    >
      {children}
    </div>
  );
}
