import { useId, type ReactNode } from "react";
import {
  eyebrowClass,
  primaryButtonClass,
  sectionTitleClass,
} from "../primitives/typography";

/**
 * Composable skeleton block. The `.skeleton` base (see index.css) supplies
 * the warm placeholder surface and a reduced-motion-aware shimmer; size and
 * shape come from utilities. It is always hidden from assistive technology:
 * the surrounding status or empty state carries the words.
 */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`skeleton ${className ?? ""}`.trim()} />
  );
}

export function LoadingState({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="py-10">
      <p className="text-sm text-muted">{label}…</p>
      <div className="mt-4 max-w-2xl space-y-3">
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-5/6" />
        <Skeleton className="h-3 w-2/3" />
      </div>
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  description = "This page could not be displayed. Please try again.",
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div role="alert" className="border-t border-line py-10">
      <p className={eyebrowClass}>Error</p>
      <h2 className={`${sectionTitleClass} mt-2`}>{title}</h2>
      <p className="mt-3 max-w-prose text-base text-body">{description}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className={`mt-6 ${primaryButtonClass}`}
        >
          Try again
        </button>
      ) : null}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  children,
  actions,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
  /** Next actions (links or buttons) rendered as a clear footer. */
  actions?: ReactNode;
}) {
  // Unique heading id per instance (ticket 37 / ISSUE-043): several
  // empty states may render on one page.
  const headingId = `empty-state-title-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <section aria-labelledby={headingId} className="border-t border-line py-10">
      <p className={eyebrowClass}>Nothing to show</p>
      <h2 id={headingId} className={`${sectionTitleClass} mt-2`}>
        {title}
      </h2>
      {description ? (
        <p className="mt-3 max-w-prose text-base text-body">{description}</p>
      ) : null}
      {children}
      {actions ? (
        <div className="mt-6 flex flex-wrap items-center gap-3">{actions}</div>
      ) : null}
    </section>
  );
}
