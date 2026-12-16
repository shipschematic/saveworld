import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sampleDataset } from "../domain/seed-data";
import { DatasetGate } from "./useDataset";

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function renderGate() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  function Probe() {
    return (
      <DatasetGate>
        {(dataset) => <p>{`${dataset.label} :: ${dataset.crises[0].name}`}</p>}
      </DatasetGate>
    );
  }
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return render(<Probe />, { wrapper });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("DatasetGate", () => {
  it("shows a loading state while the request is pending", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise<Response>(() => {}))
    );
    renderGate();
    expect(screen.getByRole("status")).toHaveTextContent(/loading data/i);
  });

  it("renders API data on success", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse(sampleDataset))
    );
    renderGate();
    expect(
      await screen.findByText(
        new RegExp(
          sampleDataset.crises[0].name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
        )
      )
    ).toBeInTheDocument();
  });

  it("shows an error state on failure and never falls back to sample data", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse({}, 503))
    );
    renderGate();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /data could not be loaded/i
    );
    expect(
      screen.queryByText(new RegExp(sampleDataset.crises[0].name))
    ).toBeNull();
    expect(
      screen.queryByText(
        new RegExp(sampleDataset.label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      )
    ).toBeNull();
  });

  it("recovers via retry once the API succeeds", async () => {
    const user = userEvent.setup();
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({}, 503))
      .mockResolvedValue(jsonResponse(sampleDataset));
    vi.stubGlobal("fetch", fetchFn);
    renderGate();
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /try again/i }));
    expect(
      await screen.findByText(
        new RegExp(
          sampleDataset.crises[0].name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
        )
      )
    ).toBeInTheDocument();
  });

  it("shows an error state (not partial content) for a schema-invalid payload", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse({ nope: true }))
    );
    renderGate();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /data could not be loaded/i
    );
  });
});
