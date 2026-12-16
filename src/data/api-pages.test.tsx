import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sampleDataset } from "../domain/seed-data";
import DonatePage from "../pages/donate/DonatePage";

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function renderDonate() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{children}</MemoryRouter>
    </QueryClientProvider>
  );
  return render(<DonatePage />, { wrapper });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("pages reading from the API (no injected dataset)", () => {
  it("renders page content from API-shaped data on success", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse(sampleDataset))
    );
    renderDonate();
    expect(
      await screen.findByText(
        new RegExp(sampleDataset.label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      )
    ).toBeInTheDocument();
  });

  it("shows an honest error state (no stale sample presented as live) on API failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse({}, 503))
    );
    renderDonate();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /data could not be loaded/i
    );
    expect(
      screen.queryByText(
        new RegExp(sampleDataset.label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      )
    ).toBeNull();
  });
});
