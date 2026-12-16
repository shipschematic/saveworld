import { render, screen } from "@testing-library/react";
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

  it("renders crisis, need, appeal, story and impact selections from the dataset", () => {
    renderHome(sampleDataset, CAPTURE_INSTANT);

    // Crisis selection: actual record, profile link, freshness, unknown affected.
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

    // Need selection: humanized category, crisis context, freshness.
    expect(screen.getByText(/Food and nutrition/)).toBeVisible();
    expect(
      screen.getByRole("link", { name: /view all needs/i })
    ).toHaveAttribute("href", "/needs");

    // Appeal selection: actual active record, destination facts, no external CTA.
    expect(
      screen.getByText(/WFP emergency appeal for Sudan \(sample record\)/)
    ).toBeVisible();
    expect(screen.getAllByText(/World Food Programme/).length).toBeGreaterThan(
      0
    );
    expect(
      screen.getAllByText(/Destination last checked: 12 Jun 2026/).length
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/Funding requested: unknown/i).length
    ).toBeGreaterThan(0);
    expect(screen.queryByText(/Example Collective/)).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /view donation appeals/i })
    ).toHaveAttribute("href", "/donate");

    // Story selection: published record linked to its detail page.
    expect(
      screen.getByRole("link", {
        name: /Shelter support in Ukraine: what agencies report/i,
      })
    ).toHaveAttribute("href", "/stories/ukraine-shelter-support-sample");
    expect(screen.getByText(/Published: 15 May 2026/)).toBeVisible();

    // Impact selection: organization-reported labelled, unknown result stays unknown.
    expect(
      screen.getByText(/Emergency food assistance in Sudan \(sample summary\)/)
    ).toBeVisible();
    expect(
      screen.getAllByText(
        /reported this result itself — it is not verified by an independent source/i
      ).length
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/Unknown — quantity not recorded/).length
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/Evidence references recorded: none/i).length
    ).toBeGreaterThan(0);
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
