import { domainDatasetSchema, type DomainDataset } from "../domain/schemas";

/**
 * Base URL of the deployed D1-backed Workers read API (ticket 12).
 * Overridable with `VITE_API_BASE_URL` (see `.env.example`); local dev
 * uses `pnpm run dev:api` on http://localhost:8787.
 */
export const DEFAULT_API_BASE_URL =
  "https://saveworld-api.shipblueprint.workers.dev";

export const DATASET_TIMEOUT_MS = 15_000;

export function resolveApiBaseUrl(explicit?: string): string {
  const raw = explicit ?? import.meta.env.VITE_API_BASE_URL;
  const trimmed = typeof raw === "string" ? raw.trim() : "";
  const base = trimmed.length > 0 ? trimmed : DEFAULT_API_BASE_URL;
  return base.replace(/\/+$/, "");
}

export interface FetchDatasetOptions {
  baseUrl?: string;
  fetchFn?: typeof fetch;
  timeoutMs?: number;
}

/**
 * Fetches the whole public dataset from `GET /v1/dataset` and validates
 * it with the domain schema. Any network, HTTP, timeout, or schema
 * failure rejects — callers must show an error state and never fall
 * back to bundled sample data presented as live (spec §5).
 */
export async function fetchDataset(
  signal?: AbortSignal,
  options: FetchDatasetOptions = {}
): Promise<DomainDataset> {
  const fetchFn = options.fetchFn ?? fetch;
  const timeoutMs = options.timeoutMs ?? DATASET_TIMEOUT_MS;
  const url = `${resolveApiBaseUrl(options.baseUrl)}/v1/dataset`;

  const controller = new AbortController();
  const onExternalAbort = () => controller.abort(signal?.reason);
  if (signal) {
    if (signal.aborted) {
      controller.abort(signal.reason);
    } else {
      signal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchFn(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      throw new Error(`Dataset request failed with status ${response.status}`);
    }
    const payload: unknown = await response.json();
    return domainDatasetSchema.parse(payload);
  } finally {
    clearTimeout(timer);
    if (signal) {
      signal.removeEventListener("abort", onExternalAbort);
    }
  }
}
