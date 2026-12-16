import { afterEach, describe, expect, it, vi } from "vitest";
import { sampleDataset } from "../domain/seed-data";
import {
  DEFAULT_API_BASE_URL,
  fetchDataset,
  resolveApiBaseUrl,
} from "./dataset-client";

function jsonResponse(payload: unknown, init?: ResponseInit): Response {
  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: { "Content-Type": "application/json" },
    ...init,
  });
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("resolveApiBaseUrl", () => {
  it("defaults to the deployed worker URL", () => {
    expect(resolveApiBaseUrl()).toBe(DEFAULT_API_BASE_URL);
    expect(DEFAULT_API_BASE_URL).toBe(
      "https://saveworld-api.shipblueprint.workers.dev"
    );
  });

  it("uses an explicit base URL and trims trailing slashes", () => {
    expect(resolveApiBaseUrl("http://localhost:8787/")).toBe(
      "http://localhost:8787"
    );
    expect(resolveApiBaseUrl("  http://localhost:8787///  ")).toBe(
      "http://localhost:8787"
    );
  });

  it("honours VITE_API_BASE_URL from the environment", () => {
    vi.stubEnv("VITE_API_BASE_URL", "http://localhost:8787/");
    expect(resolveApiBaseUrl()).toBe("http://localhost:8787");
  });
});

describe("fetchDataset", () => {
  it("fetches /v1/dataset and returns the schema-parsed dataset", async () => {
    const fetchFn = vi.fn(async () => jsonResponse(sampleDataset));
    const data = await fetchDataset(undefined, {
      baseUrl: "http://localhost:8787",
      fetchFn: fetchFn as unknown as typeof fetch,
    });
    expect(fetchFn).toHaveBeenCalledTimes(1);
    const [url, init] = (fetchFn as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(url).toBe("http://localhost:8787/v1/dataset");
    expect(init.headers).toMatchObject({ Accept: "application/json" });
    expect(data.crises.map((c) => c.id)).toEqual(
      sampleDataset.crises.map((c) => c.id)
    );
    expect(data.capturedAt).toBe(sampleDataset.capturedAt);
  });

  it("rejects on non-OK HTTP status instead of returning partial data", async () => {
    const fetchFn = vi.fn(async () => jsonResponse({}, { status: 503 }));
    await expect(
      fetchDataset(undefined, {
        fetchFn: fetchFn as unknown as typeof fetch,
      })
    ).rejects.toThrow(/503/);
  });

  it("rejects a schema-invalid payload", async () => {
    const invalid = { ...sampleDataset, crises: "not-an-array" };
    const fetchFn = vi.fn(async () => jsonResponse(invalid));
    await expect(
      fetchDataset(undefined, {
        fetchFn: fetchFn as unknown as typeof fetch,
      })
    ).rejects.toThrow();
  });

  it("aborts after the timeout", async () => {
    const fetchFn = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(new DOMException("Aborted", "AbortError"))
          );
        })
    );
    await expect(
      fetchDataset(undefined, {
        fetchFn: fetchFn as unknown as typeof fetch,
        timeoutMs: 10,
      })
    ).rejects.toThrow();
  });

  it("forwards a caller AbortSignal", async () => {
    const controller = new AbortController();
    const fetchFn = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          if (init?.signal?.aborted) {
            reject(new DOMException("Aborted", "AbortError"));
            return;
          }
          init?.signal?.addEventListener("abort", () =>
            reject(new DOMException("Aborted", "AbortError"))
          );
        })
    );
    const promise = fetchDataset(controller.signal, {
      fetchFn: fetchFn as unknown as typeof fetch,
    });
    controller.abort();
    await expect(promise).rejects.toThrow();
  });
});
