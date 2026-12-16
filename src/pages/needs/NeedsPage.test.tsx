import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import {
  domainDatasetSchema,
  sampleDataset,
  type DomainDataset,
} from "../../domain/index";
import NeedsPage from "./NeedsPage";

const NOW = "2026-06-15T12:00:00.000Z";

function renderPage(dataset: DomainDataset = sampleDataset, route = "/needs") {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Routes>
        <Route
          path="/needs"
          element={<NeedsPage dataset={dataset} now={NOW} />}
        />
        <Route
          path="/crises/:slug"
          element={<div>crisis profile placeholder</div>}
        />
        <Route
          path="/organizations/:slug"
          element={<div>organization profile placeholder</div>}
        />
        <Route
          path="/opportunities"
          element={<div>opportunities placeholder</div>}
        />
      </Routes>
    </MemoryRouter>
  );
}

function cardFor(heading: RegExp): HTMLElement {
  const found = screen.getByRole("heading", { name: heading, level: 2 });
  const card = found.closest("article");
  if (!card) throw new Error(`need card not found for ${String(heading)}`);
  return card;
}

/**
 * Synthetic fixture: built by cloning the seed dataset, mutating only the
 * evidence fields under test, and re-parsing through the domain schema so
 * the fixture is a valid DomainDataset. The seed itself is never altered.
 */
function syntheticDataset(): DomainDataset {
  const clone = JSON.parse(JSON.stringify(sampleDataset)) as DomainDataset;

  // Sudan food: documented unmet > 0 (medium) + partial coverage (medium)
  // with a named responding org => under-addressed.
  const sudanFood = clone.needs.find((n) => n.id === "need-sudan-food");
  if (!sudanFood) throw new Error("seed need-sudan-food missing");
  sudanFood.reportedQuantity = {
    value: 1000,
    unit: "people",
    status: "estimated",
    confidence: "medium",
  };
  sudanFood.reportedUnmetRequirement = {
    value: 500,
    unit: "people",
    status: "estimated",
    confidence: "medium",
  };
  sudanFood.documentedResponse = {
    coverageStatus: "partial",
    description: "WFP reports a documented but partial food response.",
    organizationIds: ["org-wfp"],
    confidence: "medium",
  };

  // Ukraine shelter: documented zero unmet + substantial coverage
  // => sufficient-evidence (not under-addressed).
  const ukraineShelter = clone.needs.find(
    (n) => n.id === "need-ukraine-shelter"
  );
  if (!ukraineShelter) throw new Error("seed need-ukraine-shelter missing");
  ukraineShelter.reportedUnmetRequirement = {
    value: 0,
    unit: "people",
    status: "confirmed",
    confidence: "high",
  };
  ukraineShelter.documentedResponse = {
    coverageStatus: "substantial",
    description: "UNHCR reports substantial shelter coverage.",
    organizationIds: ["org-unhcr"],
    confidence: "high",
  };

  // Gaza healthcare: documented unmet > 0 but coverage stays unknown
  // => insufficient-evidence, never an invented gap.
  const gaza = clone.needs.find((n) => n.id === "need-gaza-healthcare");
  if (!gaza) throw new Error("seed need-gaza-healthcare missing");
  gaza.reportedUnmetRequirement = {
    value: 200,
    unit: "people",
    status: "estimated",
    confidence: "medium",
  };

  // Reliable funding figures for the Sudan appeal, kept as four distinct
  // fields: requested, pledged, received, assistance delivered.
  const appeal = clone.donationAppeals.find((a) => a.id === "appeal-wfp-sudan");
  if (!appeal) throw new Error("seed appeal-wfp-sudan missing");
  appeal.funding = {
    requested: {
      amount: 1000000,
      currency: "USD",
      status: "confirmed",
      confidence: "high",
    },
    pledged: {
      amount: 400000,
      currency: "USD",
      status: "estimated",
      confidence: "medium",
    },
    received: {
      amount: 250000,
      currency: "USD",
      status: "confirmed",
      confidence: "high",
    },
    assistanceDelivered: {
      description: "Food parcels distributed (synthetic fixture)",
      quantity: {
        value: 1000,
        unit: "parcels",
        status: "confirmed",
        confidence: "high",
      },
    },
  };

  return domainDatasetSchema.parse(clone) as DomainDataset;
}

describe("opportunity gap discovery — seed honesty (ticket 06)", () => {
  it("lists all five seed needs with separate evidence dimensions per need", () => {
    renderPage();
    expect(
      screen.getByRole("heading", {
        name: /needs and opportunity gaps/i,
        level: 1,
      })
    ).toBeInTheDocument();
    expect(screen.getByText(/5 needs shown/i)).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(5);

    const sudanFood = cardFor(/food and nutrition.*sudan/i);
    // Each dimension labelled independently — not blended into one verdict.
    expect(
      within(sudanFood).getByText(/reported quantity \(scale\):/i)
    ).toBeInTheDocument();
    expect(
      within(sudanFood).getByText(/unmet need.*reported unmet requirement:/i)
    ).toBeInTheDocument();
    expect(
      within(sudanFood).getByText(/documented response:/i)
    ).toBeInTheDocument();
    expect(within(sudanFood).getByText(/confidence:/i)).toBeInTheDocument();
    expect(within(sudanFood).getByText(/freshness:/i)).toBeInTheDocument();
    expect(
      within(sudanFood).getByText(/assessment last updated:/i)
    ).toBeInTheDocument();
    expect(within(sudanFood).getByText(/10 June 2026/)).toBeInTheDocument();
    // Unknown scale/unmet is shown as unknown, never as zero.
    expect(
      within(sudanFood).getAllByText(/unknown — not reliably reported/i).length
    ).toBeGreaterThanOrEqual(2);
  });

  it("labels sample data and states that unknown coverage is not no response", () => {
    renderPage();
    expect(
      screen.getByText(/Sample data — illustrative only/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/no composite score/i)).toBeInTheDocument();
    expect(screen.getByText(/not a ranking/i)).toBeInTheDocument();
    expect(
      screen.getByText(/low media reporting is not low need/i)
    ).toBeInTheDocument();
  });

  it("seed needs are all insufficient-evidence with reason codes and what-is-missing", () => {
    renderPage();
    const sudanFood = cardFor(/food and nutrition.*sudan/i);
    expect(
      within(sudanFood).getByText(/^Insufficient evidence$/i)
    ).toBeInTheDocument();
    expect(
      within(sudanFood).getByText(/cannot be confidently assessed/i)
    ).toBeInTheDocument();
    // Reason codes visible verbatim, plus plain-language explanations.
    expect(
      within(sudanFood).getByText(/unmet-requirement-unknown/)
    ).toBeInTheDocument();
    expect(within(sudanFood).getByText(/coverage-unknown/)).toBeInTheDocument();
    expect(
      within(sudanFood).getByText(/reported unmet requirement is unknown/i)
    ).toBeInTheDocument();
    expect(
      within(sudanFood).getByText(/documented response coverage is unknown/i)
    ).toBeInTheDocument();
    expect(within(sudanFood).getByText(/What's missing:/i)).toBeInTheDocument();
    expect(
      within(sudanFood).getByText(/does not mean zero/i)
    ).toBeInTheDocument();
    // No seed need is presented as under-addressed.
    expect(
      within(sudanFood).queryByText(/^Under-addressed$/i)
    ).not.toBeInTheDocument();
    const myanmar = cardFor(/shelter and housing.*myanmar/i);
    // Freshness is derived from the March review date; the seed record
    // itself also describes its coverage record as stale, so allow >1.
    expect(
      within(myanmar).getAllByText(/stale/i).length
    ).toBeGreaterThanOrEqual(1);
    expect(within(myanmar).getByText(/^Freshness:$/i)).toBeInTheDocument();
  });

  it("shows no composite score or ranking numbers anywhere", () => {
    renderPage();
    const text = document.body.textContent ?? "";
    expect(text).not.toMatch(/score\s*[:=]\s*\d/i);
    expect(text).not.toMatch(/\brank\s*#?\s*\d/i);
    expect(text).not.toMatch(/#\s*1\b.*(?:need|crisis)/i);
  });

  it("shows no funding figures from the seed where figures are unknown", () => {
    renderPage();
    const sudanFood = cardFor(/food and nutrition.*sudan/i);
    expect(within(sudanFood).getByText(/funding/i)).toBeInTheDocument();
    expect(
      within(sudanFood).getByText(/no reliable funding figures are documented/i)
    ).toBeInTheDocument();
    expect(
      within(sudanFood).queryByText(/Funds requested:\s*[\d]/)
    ).not.toBeInTheDocument();
    expect(
      within(sudanFood).queryByText(/Funds received:\s*[\d]/)
    ).not.toBeInTheDocument();
  });

  it("links each need to its crisis profile, responding organizations and opportunities", () => {
    renderPage();
    const sudanFood = cardFor(/food and nutrition.*sudan/i);
    expect(
      within(sudanFood)
        .getByRole("link", {
          name: /crisis profile.*sudan|sudan.*crisis profile/i,
        })
        .getAttribute("href")
    ).toBe("/crises/sudan-conflict");
    expect(
      within(sudanFood)
        .getByRole("link", { name: /world food programme/i })
        .getAttribute("href")
    ).toBe("/organizations/world-food-programme");
    expect(
      within(sudanFood)
        .getByRole("link", { name: /opportunities for this crisis/i })
        .getAttribute("href")
    ).toBe("/opportunities?crisis=crisis-sudan-conflict");

    const ukraine = cardFor(/shelter and housing.*ukraine/i);
    expect(
      within(ukraine).getByRole("link", { name: /unhcr/i }).getAttribute("href")
    ).toBe("/organizations/unhcr");
  });

  it("documents its alphabetical sort basis and is not a severity ranking", () => {
    renderPage();
    expect(screen.getByText(/alphabetical/i)).toBeInTheDocument();
    expect(screen.getByText(/not a ranking of severity/i)).toBeInTheDocument();
    const headings = screen
      .getAllByRole("heading", { level: 2 })
      .map((h) => h.textContent ?? "");
    // Gaza, Myanmar, Sudan (food, shelter), Ukraine — crisis A-Z, then category A-Z.
    expect(headings[0]).toMatch(/gaza/i);
    expect(headings[1]).toMatch(/myanmar/i);
    expect(headings[2]).toMatch(/sudan/i);
    expect(headings[4]).toMatch(/ukraine/i);
  });
});

describe("opportunity gap discovery — filters (ticket 06)", () => {
  it("filters by crisis, category, urgency, response phase and gap status", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(
      screen.getByLabelText(/sudan conflict \(sample record\)/i)
    );
    expect(screen.getByText(/2 needs shown/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /food and nutrition.*sudan/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /ukraine/i })
    ).not.toBeInTheDocument();
    await user.click(
      screen.getByLabelText(/sudan conflict \(sample record\)/i)
    );

    await user.click(screen.getByLabelText(/^shelter and housing$/i));
    expect(screen.getByText(/3 needs shown/i)).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /food and nutrition/i })
    ).not.toBeInTheDocument();
    await user.click(screen.getByLabelText(/^shelter and housing$/i));

    await user.click(screen.getByLabelText(/^critical$/i));
    expect(
      screen.queryByRole("heading", { name: /ukraine/i })
    ).not.toBeInTheDocument();
    await user.click(screen.getByLabelText(/^critical$/i));

    await user.click(screen.getByLabelText(/^recovery$/i));
    expect(
      screen.getByRole("heading", { name: /myanmar/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /sudan/i })
    ).not.toBeInTheDocument();
    await user.click(screen.getByLabelText(/^recovery$/i));

    await user.click(screen.getByLabelText(/insufficient evidence/i));
    expect(screen.getByText(/5 needs shown/i)).toBeInTheDocument();
  });

  it("filtering to under-addressed on seed data shows an honest empty state with clear-filters", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByLabelText(/^under-addressed$/i));
    expect(screen.getByText(/no needs match/i)).toBeInTheDocument();
    expect(
      screen.getByText(/does not mean there is no need/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /food and nutrition.*sudan/i })
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /clear filters/i }));
    expect(screen.getByText(/5 needs shown/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /food and nutrition.*sudan/i })
    ).toBeInTheDocument();
  });
});

describe("opportunity gap discovery — synthetic evidence qualifies (ticket 06)", () => {
  it("renders under-addressed only when documented unmet and partial coverage qualify", () => {
    renderPage(syntheticDataset());
    const sudanFood = cardFor(/food and nutrition.*sudan/i);
    expect(
      within(sudanFood).getByText(/^Under-addressed$/i)
    ).toBeInTheDocument();
    expect(
      within(sudanFood).getByText(/documented unmet requirement/i)
    ).toBeInTheDocument();
    expect(
      within(sudanFood).getByText(/unmet-requirement-documented/)
    ).toBeInTheDocument();
    expect(within(sudanFood).getByText(/coverage-partial/)).toBeInTheDocument();
    expect(within(sudanFood).getByText(/500 people/)).toBeInTheDocument();
    expect(
      within(sudanFood).queryByText(/cannot be confidently assessed/i)
    ).not.toBeInTheDocument();
  });

  it("renders sufficient-evidence for documented zero unmet with substantial response", () => {
    renderPage(syntheticDataset());
    const ukraine = cardFor(/shelter and housing.*ukraine/i);
    expect(
      within(ukraine).getByText(/^Sufficient evidence$/i)
    ).toBeInTheDocument();
    expect(
      within(ukraine).queryByText(/^Under-addressed$/i)
    ).not.toBeInTheDocument();
  });

  it("keeps documented unmet with unknown coverage as insufficient-evidence", () => {
    renderPage(syntheticDataset());
    const gaza = cardFor(/healthcare.*gaza/i);
    expect(
      within(gaza).getByText(/^Insufficient evidence$/i)
    ).toBeInTheDocument();
    expect(within(gaza).getByText(/coverage-unknown/)).toBeInTheDocument();
    expect(within(gaza).getByText(/200 people/)).toBeInTheDocument();
  });

  it("under-addressed needs are discoverable through the status filter", async () => {
    const user = userEvent.setup();
    renderPage(syntheticDataset());

    await user.click(screen.getByLabelText(/^under-addressed$/i));
    expect(screen.getByText(/1 need shown/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /food and nutrition.*sudan/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /ukraine/i })
    ).not.toBeInTheDocument();
  });

  it("shows reliable funding figures separately, never pledges as received or delivered", () => {
    renderPage(syntheticDataset());
    const sudanFood = cardFor(/food and nutrition.*sudan/i);
    expect(
      within(sudanFood).getByText(/Funds requested: 1,000,000 USD/)
    ).toBeInTheDocument();
    expect(
      within(sudanFood).getByText(/Funds pledged: 400,000 USD/)
    ).toBeInTheDocument();
    expect(
      within(sudanFood).getByText(/Funds received: 250,000 USD/)
    ).toBeInTheDocument();
    expect(
      within(sudanFood).getByText(
        /Food parcels distributed \(synthetic fixture\)/
      )
    ).toBeInTheDocument();
    expect(
      within(sudanFood).getByText(/pledged[^.]*not counted as received/i)
    ).toBeInTheDocument();
    expect(
      within(sudanFood).getByText(
        /documented funds received are less than documented funds requested/i
      )
    ).toBeInTheDocument();
    expect(
      within(sudanFood).queryByText(
        /no reliable funding figures are documented/i
      )
    ).not.toBeInTheDocument();
  });
});

describe("needs shareable state (ticket 33)", () => {
  it("deep link restores the crisis facet", () => {
    renderPage(sampleDataset, "/needs?crisis=crisis-sudan-conflict");
    expect(screen.getByText(/2 needs shown/i)).toBeInTheDocument();
    expect(
      screen.getByLabelText(/sudan conflict \(sample record\)/i)
    ).toBeChecked();
  });

  it("ignores invalid facet values on parse", () => {
    renderPage(sampleDataset, "/needs?category=bogus");
    expect(screen.getByText(/5 needs shown/i)).toBeInTheDocument();
  });

  it("gap zero-match from URL keeps panel clear", async () => {
    const user = userEvent.setup();
    renderPage(sampleDataset, "/needs?gap=under-addressed");
    expect(screen.getByText(/0 needs shown/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /clear filters/i }));
    expect(screen.getByText(/5 needs shown/i)).toBeInTheDocument();
  });

  it("distinguishes no records in dataset from zero matching filters", () => {
    renderPage({ ...sampleDataset, needs: [] });
    expect(screen.getByText(/No needs in this dataset/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/No needs match the selected filters/i)
    ).not.toBeInTheDocument();
  });
});
