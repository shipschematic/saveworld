import type { DomainDataset } from "../../domain";
import { CautionNote } from "../primitives/Primitives";
import { formatDate } from "./story-labels";

/** Visible sample-data labelling; sample data is never presented as live. */
export default function SampleDataNote({
  dataset,
}: {
  dataset: DomainDataset;
}) {
  if (dataset.kind !== "sample") return null;
  return (
    <CautionNote className="mt-6">
      {dataset.label} This is sample data captured{" "}
      {formatDate(dataset.capturedAt)} — not live crisis information. Freshness
      is shown as of today; verify current status at each named source.
    </CautionNote>
  );
}
