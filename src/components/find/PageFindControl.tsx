/**
 * Page-local find control (ticket 36, spec #17).
 *
 * Filters only the records already listed on the current page, in
 * place. It is deliberately not the global header search (ticket 30)
 * and keeps no URL state (shareable directory state is ticket 33's
 * seam): the query lives in page-local state and clearing it restores
 * the full listed records. It never re-ranks, re-groups or re-labels
 * records — pages apply it as a filter over their existing order.
 */
export default function PageFindControl({
  id,
  label,
  placeholder,
  query,
  onQueryChange,
  statusText,
}: {
  id: string;
  label: string;
  placeholder?: string;
  query: string;
  onQueryChange: (query: string) => void;
  statusText: string | null;
}) {
  return (
    <div className="mt-6 max-w-prose">
      <label
        htmlFor={id}
        className="block text-sm font-semibold text-slate-900"
      >
        {label}
      </label>
      <div className="mt-2 flex flex-wrap gap-3">
        <input
          id={id}
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          className="min-h-11 w-full max-w-md rounded-md border border-slate-400 px-3 py-2 text-base text-slate-900"
        />
        {query ? (
          <button
            type="button"
            onClick={() => onQueryChange("")}
            className="inline-flex min-h-11 items-center rounded-md border border-teal-800 px-4 py-2 font-semibold text-teal-900 hover:bg-teal-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
          >
            Clear find
          </button>
        ) : null}
      </div>
      {statusText ? (
        <p aria-live="polite" className="mt-2 text-sm text-slate-700">
          {statusText}
        </p>
      ) : null}
      <p className="mt-1 text-sm text-slate-600">
        Find filters only the records listed on this page. It does not search
        other pages, and it does not change their order, grouping or evidence
        labels.
      </p>
    </div>
  );
}
