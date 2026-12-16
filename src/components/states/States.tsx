import { useId, type ReactNode } from "react";
import {
  primaryButtonClass,
  sectionTitleClass,
} from "../primitives/typography";

export function LoadingState({ label = "Loading" }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-3 py-12"
    >
      <span
        aria-hidden="true"
        className="h-5 w-5 animate-spin rounded-full border-2 border-line-strong border-t-primary motion-reduce:animate-none"
      />
      <p className="text-base text-body">{label}…</p>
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
    <div role="alert" className="py-12">
      <h2 className={sectionTitleClass}>{title}</h2>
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
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  // Unique heading id per instance (ticket 37 / ISSUE-043): several
  // empty states may render on one page.
  const headingId = `empty-state-title-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <section aria-labelledby={headingId} className="py-10">
      <h2 id={headingId} className={sectionTitleClass}>
        {title}
      </h2>
      {description ? (
        <p className="mt-3 max-w-prose text-base text-body">{description}</p>
      ) : null}
      {children}
    </section>
  );
}
