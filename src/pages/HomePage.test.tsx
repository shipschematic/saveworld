import { render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { sampleDataset } from "../domain";
import type { DomainDataset } from "../domain";
import HomePage from "./HomePage";

const CAPTURE_INSTANT = "2026-06-15T12:00:00.000Z";

function renderHome(dataset: DomainDataset = sampleDataset, now?: string) {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={<HomePage dataset={dataset} now={now} />} />
      </Routes>
    </MemoryRouter>
  );
}

describe("HomePage global entry surface (ticket 29)", () => {
  it("states the sample limitation and coverage plainly, with no invented numbers", () => {
    const { container } = renderHome(sampleDataset, CAPTURE_INSTANT);

    expect(screen.getByText(/sample data — illustrative only/i)).toBeVisible();
    expect(screen.getAllByText(/limited selection/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/not comprehensive/i)).toBeVisible();
    expect(screen.getAllByText(/not live/i).length).toBeGreaterThan(0);
    expect(
      screen.getByText(/never as zero, and never as absence of need/i)
    ).toBeVisible();
    expect(
      screen.getByText(
        /freshness is assessed from each record.s last-reviewed date at the current reference instant/i
      )
    ).toBeVisible();
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/\d[\d,]*\s+(people|lives|households)\b/i);
    expect(text).not.toMatch(/lives saved/i);
    expect(text).not.toMatch(/crises worldwide:\s*\d/i);
  });

  it("renders the crisis band from the dataset with context, not a ranking", () => {
    renderHome(sampleDataset, CAPTURE_INSTANT);

    const band = screen.getByRole("region", { name: /crises in view/i });
    // One short band, capped at three records.
    expect(within(band).getAllByRole("listitem")).toHaveLength(3);
    expect(
      screen.getByRole("link", { name: /sudan conflict \(sample record\)/i })
    ).toHaveAttribute("href", "/crises/sudan-conflict");
    expect(
      screen.getAllByText(/Last reviewed 10 Jun 2026 · Current/).length
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText(
        /Affected people: unknown — not available in this sample record/
      ).length
    ).toBeGreaterThan(0);
    expect(within(band).getAllByText("Sources").length).toBeGreaterThan(0);

    // The five long record sections are gone; their pathways remain.
    expect(
      screen.queryByRole("link", { name: /view all needs/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /view donation appeals/i })
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Needs" })).toHaveAttribute(
      "href",
      "/needs"
    );
    expect(screen.getByRole("link", { name: "Donate" })).toHaveAttribute(
      "href",
      "/donate"
    );
  });

  it("never renders an external donation destination from the homepage", () => {
    const { container } = renderHome(sampleDataset, CAPTURE_INSTANT);
    expect(container.querySelector('a[href^="http"]')).toBeNull();
  });

  it("assesses freshness at the injected reference instant, not the dataset capture date", () => {
    renderHome(sampleDataset, "2026-12-31T12:00:00.000Z");
    expect(
      screen.getAllByText(
        /Last reviewed 10 Jun 2026 · Stale — not current information/
      ).length
    ).toBeGreaterThan(0);
    expect(screen.getAllByText(/This record is stale/).length).toBeGreaterThan(
      0
    );
  });

  it("keeps all eight product pathways present and working", () => {
    renderHome(sampleDataset, CAPTURE_INSTANT);
    const pathways: Array<[string, string]> = [
      ["Explore", "/explore"],
      ["Crises", "/crises"],
      ["Needs", "/needs"],
      ["Organizations", "/organizations"],
      ["Opportunities", "/opportunities"],
      ["Donate", "/donate"],
      ["Stories", "/stories"],
      ["Impact", "/impact"],
    ];
    for (const [label, href] of pathways) {
      expect(screen.getByRole("link", { name: label })).toHaveAttribute(
        "href",
        href
      );
    }
  });

  it("shows honest empty selections for an empty dataset instead of inventing records", () => {
    renderHome(
      {
        ...sampleDataset,
        crises: [],
        needs: [],
        donationAppeals: [],
        stories: [],
        impactRecords: [],
      },
      CAPTURE_INSTANT
    );
    expect(
      screen.getByText(
        /No published crisis records are included in this homepage selection/i
      )
    ).toBeVisible();
    expect(screen.getByText(/not comprehensive/i)).toBeVisible();
    // Pathways still work with no records.
    expect(screen.getByRole("link", { name: "Explore" })).toHaveAttribute(
      "href",
      "/explore"
    );
  });
});
