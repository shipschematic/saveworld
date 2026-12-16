import type { ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  eyebrowClass,
  inlineLinkClass,
  leadTextClass,
  pageTitleClass,
  primaryButtonClass,
  secondaryButtonClass,
  sectionTitleClass,
} from "../components/primitives/typography";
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

function trustTone(result: SearchResult): string {
  const trust = result.trustAssessment;
  if (!trust || trust.classification === null || trust.expired) {
    return "border-attention-border bg-attention-bg text-attention-text";
  }
  if (trust.classification === "VERIFIED") {
    return "border-verified-border bg-verified-bg text-verified-text";
  }
  return "border-line bg-surface-sunken text-ink-soft";
}

function focusHeaderSearch() {
  document.getElementById("site-search")?.focus();
}

const reviseButtonClass = `mt-6 ${primaryButtonClass}`;
const clearLinkClass = `mt-6 ml-3 ${secondaryButtonClass}`;

function EmptySearch({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <section
      aria-labelledby="search-empty-title"
      className="mt-12 border-t border-line pt-10"
    >
      <p className={eyebrowClass}>Search</p>
      <h2 id="search-empty-title" className={`${sectionTitleClass} mt-2`}>
        {title}
      </h2>
      <p className="mt-3 max-w-prose text-sm leading-relaxed text-body">
        {description}
      </p>
      {children}
    </section>
  );
}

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
    <div className="pb-16">
      <header>
        <p className={eyebrowClass}>
          Search
          <span aria-hidden="true" className="h-px w-6 bg-line-strong" />
          All published records
        </p>
        <h1 className={`${pageTitleClass} mt-3`}>Search</h1>
        <p className={leadTextClass}>Search across SAVE THE WORLD.</p>
      </header>

      {!query ? (
        <EmptySearch
          title="No search performed"
          description="Enter a search in the header search box to look across this dataset. A search with no query shows no records, and that does not mean there is no humanitarian need."
        >
          {reviseButton}
        </EmptySearch>
      ) : outcome.total === 0 ? (
        <EmptySearch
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
        </EmptySearch>
      ) : (
        <>
          <p
            className="mt-8 flex flex-wrap items-baseline gap-x-2 border-t border-line pt-5 text-sm text-body"
            role="status"
          >
            <span className="data-num text-ink">{outcome.total}</span>{" "}
            {outcome.total === 1 ? "result" : "results"} for{" "}
            {`\u201C${query}\u201D`}, grouped by type. Ordering is by words
            matched, then alphabetical — never by payment or promotion.
          </p>
          {SEARCH_INDEXED_TYPES.map((type) => {
            const items = outcome.byType[type];
            if (items.length === 0) return null;
            const headingId = "search-results-" + type;
            return (
              <section key={type} aria-labelledby={headingId} className="mt-12">
                <h2
                  id={headingId}
                  className={`${sectionTitleClass} flex items-baseline gap-3`}
                >
                  {SEARCH_TYPE_LABELS[type]}
                  <span className="data-num text-sm font-normal text-muted">
                    ({items.length})
                  </span>
                </h2>
                <ul className="mt-4 divide-y divide-line border-y border-line">
                  {items.map((result) => {
                    const trust = trustLine(result);
                    return (
                      <li key={result.id} className="py-5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="data-num rounded-full border border-line px-2 py-0.5 text-xs uppercase tracking-[0.12em] text-muted">
                            {SEARCH_TYPE_SINGULAR[type]}
                          </span>
                          <span className="data-num text-xs text-muted">
                            {capitalize(result.freshness)}
                            {" · "}
                            {formatReviewedDate(result.reviewedAt)}
                            {result.statusLabel
                              ? " · " + result.statusLabel
                              : ""}
                          </span>
                        </div>
                        <h3 className="mt-2 font-display text-display-xs font-medium text-ink">
                          <Link to={result.href} className={inlineLinkClass}>
                            {result.title}
                          </Link>
                        </h3>
                        {trust ? (
                          <p
                            className={`mt-2 inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${trustTone(result)}`}
                          >
                            {trust}
                          </p>
                        ) : null}
                        <p className="mt-2 max-w-prose text-sm leading-relaxed text-body">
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
        <p className="mt-12 max-w-prose border-t border-line pt-5 text-xs leading-relaxed text-muted">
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
