import type { ReactNode } from "react";

export function LoadingState({ label = "Loading" }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-3 py-12"
    >
      <span
        aria-hidden="true"
        className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-teal-800 motion-reduce:animate-none"
      />
      <p className="text-base text-slate-700">{label}…</p>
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
      <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
      <p className="mt-3 max-w-prose text-base text-slate-700">{description}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-6 inline-flex min-h-11 items-center rounded-md bg-teal-800 px-5 py-2 font-semibold text-white hover:bg-teal-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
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
  return (
    <section aria-labelledby="empty-state-title" className="py-10">
      <h2 id="empty-state-title" className="text-2xl font-bold text-slate-900">
        {title}
      </h2>
      {description ? (
        <p className="mt-3 max-w-prose text-base text-slate-700">
          {description}
        </p>
      ) : null}
      {children}
    </section>
  );
}
