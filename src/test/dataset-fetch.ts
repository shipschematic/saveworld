import { vi } from "vitest";
import type { DomainDataset } from "../domain/schemas";
import { sampleDataset } from "../domain/seed-data";

/**
 * Stubs global `fetch` so the app's dataset query resolves with
 * API-shaped fixture data (the seed dataset, schema-valid). Test-only:
 * production code must never import the seed (ticket 13).
 */
export function stubDatasetFetch(dataset: DomainDataset = sampleDataset): void {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      return new Response(JSON.stringify(dataset), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    })
  );
}
