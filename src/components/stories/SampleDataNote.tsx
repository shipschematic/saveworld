import type { DomainDataset } from "../../domain";
import { formatDate } from "./story-labels";

/** Visible sample-data labelling; sample data is never presented as live. */
export default function SampleDataNote({
  dataset,
}: {
  dataset: DomainDataset;
}) {
  if (dataset.kind !== "sample") return null;
  return (
    <p
      role="note"
      className="mt-6 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-base text-amber-950"
    >
      {dataset.label} This is sample data captured{" "}
      {formatDate(dataset.capturedAt)} — not live crisis information. Freshness
      is shown as of that capture date; verify current status at each named
      source.
    </p>
  );
}
