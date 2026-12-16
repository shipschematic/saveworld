import { useSearchParams } from "react-router-dom";
import { EmptyState } from "../components/states/States";

export default function SearchPage() {
  const [params] = useSearchParams();
  const query = params.get("q")?.trim() ?? "";
  return (
    <div>
      <h1 className="text-4xl font-extrabold tracking-tight text-slate-950">
        Search
      </h1>
      <p className="mt-4 max-w-prose text-lg text-slate-700">
        Search across SAVE THE WORLD.
      </p>
      <EmptyState
        title={
          query ? `No results for \u201C${query}\u201D` : "No search performed"
        }
        description="Search is not available yet in this foundation release, so no crisis information is shown. An empty result here does not mean there is no humanitarian need."
      />
    </div>
  );
}
