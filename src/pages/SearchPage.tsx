import { Link, useSearchParams } from "react-router-dom";
import { EmptyState } from "../components/states/States";
import {
  SEARCH_INDEXED_TYPES,
  SEARCH_TYPE_LABELS,
  sampleDataset,
  searchDataset,
  type SearchResult,
  type SearchResultType,
} from "../domain";

const SEARCH_TYPE_SINGULAR: Record<SearchResultType, string> = {
  crisis: "Crisis",
  organization: "Organization",
  need: "Need",
  opportunity: "Opportunity",
  story: "Story",
  source: "Source",
};

function formatReviewedDate(iso: string | null): string {
  if (!iso) return "review date not recorded";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "review date not recorded";
  return (
    "reviewed " +
    new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(date)
  );
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function trustLine(result: SearchResult): string | null {
  if (!result.trustAssessment) return null;
  const { classification, expired } = result.trustAssessment;
  if (classification === null) {
    return "Trust: UNVERIFIED — no trust assessment on record";
  }
  if (expired) {
    return (
      "Trust: " +
      classification +
      " — assessment expired; re-verify at the organization profile before relying on it"
    );
  }
  if (classification === "UNVERIFIED") {
    return "Trust: UNVERIFIED — not a trusted donation destination";
  }
  return "Trust: " + classification;
}

function focusHeaderSearch() {
  document.getElementById("site-search")?.focus();
}

const reviseButtonClass =
  "mt-6 inline-flex min-h-11 items-center rounded-md bg-teal-800 px-5 py-2 font-semibold text-white hover:bg-teal-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800";
const clearLinkClass =
  "mt-6 ml-3 inline-flex min-h-11 items-center rounded-md border border-slate-400 px-5 py-2 font-semibold text-slate-900 hover:bg-slate-100 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800";

export default function SearchPage() {
  const [params] = useSearchParams();
  const query = params.get("q")?.trim() ?? "";
  const outcome = searchDataset(sampleDataset, query);
  const reviseButton = (
    <button
      type="button"
      onClick={focusHeaderSearch}
      className={reviseButtonClass}
    >
      Revise search
    </button>
  );

  return (
    <div>
      <h1 className="text-4xl font-extrabold tracking-tight text-slate-950">
        Search
      </h1>
      <p className="mt-4 max-w-prose text-lg text-slate-700">
        Search across SAVE THE WORLD.
      </p>

      {!query ? (
        <EmptyState
          title="No search performed"
          description="Enter a search in the header search box to look across this dataset. A search with no query shows no records, and that does not mean there is no humanitarian need."
        >
          {reviseButton}
        </EmptyState>
      ) : outcome.total === 0 ? (
        <EmptyState
          title={"No results for \u201C" + query + "\u201D"}
          description={
            outcome.indexedCount > 0
              ? "No records in this dataset matched your search. This does not mean there is no humanitarian need — records that do not match these words, or that are not in this dataset at all, are not evidence of absence of need. Try different words, or clear the search."
              : "No records in this dataset matched your search, and this dataset contains no searchable records to match against. This does not mean there is no humanitarian need — missing data is not evidence of absence of need."
          }
        >
          {reviseButton}
          <Link to="/search" className={clearLinkClass}>
            Clear search
          </Link>
        </EmptyState>
      ) : (
        <>
          <p className="mt-6 text-base text-slate-700" role="status">
            {outcome.total} {outcome.total === 1 ? "result" : "results"} for{" "}
            {"\u201C"}
            {query}
            {"\u201D"}, grouped by type. Ordering is by words matched, then
            alphabetical — never by payment or promotion.
          </p>
          {SEARCH_INDEXED_TYPES.map((type) => {
            const items = outcome.byType[type];
            if (items.length === 0) return null;
            const headingId = "search-results-" + type;
            return (
              <section key={type} aria-labelledby={headingId} className="mt-10">
                <h2
                  id={headingId}
                  className="text-2xl font-bold text-slate-900"
                >
                  {SEARCH_TYPE_LABELS[type]} ({items.length})
                </h2>
                <ul className="mt-4 space-y-4">
                  {items.map((result) => {
                    const trust = trustLine(result);
                    return (
                      <li
                        key={result.id}
                        className="rounded-lg border border-slate-200 p-4"
                      >
                        <h3 className="text-lg font-semibold text-slate-950">
                          <Link
                            to={result.href}
                            className="underline decoration-teal-700 decoration-2 underline-offset-4 hover:text-teal-900 focus-visible:outline-3 focus-visible:outline-teal-800"
                          >
                            {result.title}
                          </Link>
                        </h3>
                        <p className="mt-1 text-sm font-medium text-teal-900">
                          {SEARCH_TYPE_SINGULAR[type]} ·{" "}
                          {capitalize(result.freshness)}
                          {" — "}
                          {formatReviewedDate(result.reviewedAt)}
                          {result.statusLabel ? " · " + result.statusLabel : ""}
                        </p>
                        {trust ? (
                          <p className="mt-1 text-sm font-medium text-slate-800">
                            {trust}
                          </p>
                        ) : null}
                        <p className="mt-2 max-w-prose text-base text-slate-700">
                          {result.summary}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </>
      )}

      {query ? (
        <p className="mt-10 max-w-prose border-t border-slate-200 pt-4 text-sm text-slate-600">
          Search covers {outcome.indexedCount} published records in this
          dataset: crises, organizations, needs, opportunities, stories and
          sources. It does not include donation appeals, impact records,
          evidence records or crisis updates — those are decided and checked on
          their own pages, so they are never presented as search findings. To
          act on a result, open it and continue through the linked
          organization&rsquo;s official channels.
        </p>
      ) : null}
    </div>
  );
}
