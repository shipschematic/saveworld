import { Link, useParams } from "react-router-dom";
import { sampleDataset } from "../../domain/index";
import { EmptyState } from "../../components/states/States";

/**
 * Stable target for `/crises/:slug` deep links from the directory and
 * map (ticket 04). The full crisis profile is ticket 05; this page
 * intentionally does the minimum: it confirms the slug resolves to a
 * sample crisis (or honestly says it does not) and links back to the
 * directory, where freshness and attribution are shown.
 */
export default function CrisisProfilePlaceholder() {
  const { slug } = useParams<{ slug: string }>();
  const crisis = sampleDataset.crises.find((c) => c.slug === slug);
  return (
    <div>
      <h1 className="text-4xl font-extrabold tracking-tight text-slate-950">
        {crisis ? crisis.name : "Crisis profile"}
      </h1>
      <p className="mt-4 max-w-prose text-base text-slate-700">
        {crisis
          ? "The full crisis profile for this record is being built next. Its status, sources, and freshness are available now in the crisis directory."
          : `No sample crisis with slug “${slug ?? ""}” was found. This does not mean no humanitarian need exists there — only that this dataset has no such record.`}
      </p>
      <EmptyState
        title="Crisis profile coming soon"
        description="This direct link is stable and will resolve to the full crisis profile when it ships."
      />
      <Link
        to="/crises"
        className="mt-2 inline-flex min-h-11 items-center rounded-md bg-teal-800 px-5 py-2 font-semibold text-white hover:bg-teal-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
      >
        Back to crisis directory
      </Link>
    </div>
  );
}
