import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import {
  sampleDataset,
  type DomainDataset,
  type ImpactRecord,
} from "../../domain";
import ImpactPage from "./ImpactPage";

function renderImpact(dataset: DomainDataset = sampleDataset) {
  return render(
    <MemoryRouter initialEntries={["/impact"]}>
      <Routes>
        <Route
          path="/impact"
          element={
            <ImpactPage dataset={dataset} now="2026-06-15T12:00:00.000Z" />
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

const verifiedImpact: ImpactRecord = {
  id: "impact-verified-sample",
  organizationId: "org-wfp",
  crisisId: "crisis-sudan-conflict",
  programmeName: "Verified sample distribution (sample)",
  category: "assistance-delivered",
  result: {
    value: 1200,
    unit: "household kits",
    status: "confirmed",
    confidence: "high",
  },
  reportingPeriod: {
    startsAt: "2026-01-01T00:00:00.000Z",
    endsAt: "2026-03-31T00:00:00.000Z",
  },
  verificationStatus: "independently-verified",
  evidenceIds: ["ev-impact-sample"],
  remainingChallenges: "Distribution gaps remain in one sample region.",
  publishedAt: "2026-05-01T00:00:00.000Z",
  attribution: sampleDataset.impactRecords[0].attribution,
};

const verifiedDataset: DomainDataset = {
  ...sampleDataset,
  impactRecords: [...sampleDataset.impactRecords, verifiedImpact],
  evidenceRecords: [
    ...sampleDataset.evidenceRecords,
    {
      id: "ev-impact-sample",
      sourceId: "src-wfp",
      relatedEntityType: "impact-record",
      relatedEntityId: "impact-verified-sample",
      claim:
        "Independent audit sample confirms the recorded distribution in this sample record.",
      geographicScope: "Sudan",
      verificationStatus: "confirmed",
      confidence: "high",
      publishedAt: "2026-05-01T00:00:00.000Z",
      retrievedAt: "2026-06-10T00:00:00.000Z",
      originalReferenceUrl: "https://example.org/independent-audit",
    },
  ],
};

function cardFor(programme: RegExp) {
  const heading = screen.getByRole("heading", { name: programme });
  const card = heading.closest("li");
  expect(card).not.toBeNull();
  return within(card as HTMLElement);
}

/**
 * The summary band is a labelled region; each tile is the nearest div
 * around its visible label. Tests assert the visible text only, so the
 * counts must stay honest on their own, not through test hooks.
 */
function summaryTile(label: string): HTMLElement {
  const summary = screen.getByRole("region", { name: /record summary/i });
  const tile = within(summary).getByText(label).closest("div");
  expect(tile).not.toBeNull();
  return tile as HTMLElement;
}

describe("Humanity in Action impact page", () => {
  it("shows seed organization-reported records with unknown quantities never rendered as zero or outcomes", () => {
    renderImpact();
    expect(
      screen.getByRole("heading", { level: 1, name: /humanity in action/i })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/sample data/i).length).toBeGreaterThan(0);

    const wfp = cardFor(/emergency food assistance in sudan/i);
    expect(wfp.getAllByText(/organization-reported/i).length).toBeGreaterThan(
      0
    );
    expect(
      wfp.getByText(/not verified by an independent source/i)
    ).toBeInTheDocument();
    // Unknown quantity stays unknown — never 0, never an outcome figure.
    expect(
      wfp.getAllByText(/unknown — quantity not recorded/i).length
    ).toBeGreaterThan(0);
    expect(wfp.queryByText(/reported result:\s*0/i)).not.toBeInTheDocument();
    expect(wfp.getAllByText(/assistance delivered/i).length).toBeGreaterThan(0);
    expect(wfp.getByText("Definition")).toBeInTheDocument();
    expect(
      wfp.getByText(/assistance delivered \(unit not recorded\)/i)
    ).toBeInTheDocument();
    expect(wfp.getByText(/1 january 2026.*31 march 2026/i)).toBeInTheDocument();
    expect(
      wfp.getByRole("link", { name: /world food programme/i })
    ).toHaveAttribute("href", "/organizations/world-food-programme");
    expect(wfp.getByRole("link", { name: /sudan conflict/i })).toHaveAttribute(
      "href",
      "/crises/sudan-conflict"
    );
    // Remaining challenges stay visible alongside progress.
    expect(wfp.getByText(/remaining challenges/i)).toBeInTheDocument();
    expect(
      wfp.getByText(/access constraints and funding gaps/i)
    ).toBeInTheDocument();
    // No evidence recorded: disclosed explicitly, never upgraded.
    expect(
      wfp.getByText(/no evidence references are recorded/i)
    ).toBeInTheDocument();
    expect(
      wfp.getByText(/no evidence linked — not independently verified/i)
    ).toBeInTheDocument();
    expect(wfp.getByText("Evidence trail")).toBeInTheDocument();
    // The group description stays attached to its section.
    expect(
      screen.getByText(/reported by the organization itself/i)
    ).toBeInTheDocument();
    expect(wfp.queryByText("Independently verified")).not.toBeInTheDocument();

    // Seed page has no independently-verified group or badge; the phrase
    // above appears only inside the explicit no-evidence limitation.
    expect(
      screen.queryByRole("heading", {
        name: /independently verified outcomes/i,
      })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("Independently verified")
    ).not.toBeInTheDocument();
  });

  it("summarises only counts derived from the listed records, with unknown never folded into a total", () => {
    renderImpact();
    expect(summaryTile("Records listed")).toHaveTextContent("2");
    expect(summaryTile("Verified records")).toHaveTextContent("0");
    expect(summaryTile("Organization-reported")).toHaveTextContent("2");
    expect(summaryTile("Linked evidence")).toHaveTextContent("0 / 2");
    expect(summaryTile("Linked evidence")).toHaveTextContent(
      /records with inspectable evidence/i
    );
    // Unknown keeps its own count; it is never presented as zero or an
    // outcome, and no funding-stage total is offered.
    expect(
      screen.getByText(/unknown result quantities: 2 of 2/i)
    ).toBeInTheDocument();
    expect(screen.getAllByText(/unknown is not zero/i).length).toBeGreaterThan(
      0
    );
    expect(screen.queryByText(/lives saved/i)).not.toBeInTheDocument();
  });

  it("draws an inline evidence bar only where a real proportion exists", () => {
    const { unmount } = renderImpact();
    expect(
      summaryTile("Linked evidence").querySelector("[data-evidence-bar]")
    ).toHaveStyle({ width: "0%" });
    expect(
      summaryTile("Records listed").querySelector("[data-evidence-bar]")
    ).toBeNull();
    expect(
      summaryTile("Verified records").querySelector("[data-evidence-bar]")
    ).toBeNull();
    unmount();

    renderImpact(verifiedDataset);
    expect(summaryTile("Records listed")).toHaveTextContent("3");
    expect(summaryTile("Verified records")).toHaveTextContent("1");
    expect(summaryTile("Organization-reported")).toHaveTextContent("2");
    expect(summaryTile("Linked evidence")).toHaveTextContent("1 / 3");
    // 1 of 3 records has inspectable evidence: a real proportion, not a
    // decorative sparkline.
    expect(
      summaryTile("Linked evidence").querySelector("[data-evidence-bar]")
    ).toHaveStyle({ width: "33%" });
  });

  it("keeps each record's evidence trail behind a native disclosure instead of a wall of text", () => {
    renderImpact(verifiedDataset);
    const card = cardFor(/verified sample distribution/i);
    const summary = card.getByText("Evidence trail");
    const details = summary.closest("details");
    expect(details).not.toBeNull();
    expect(details).not.toHaveAttribute("open");
    expect(card.getByText(/1 linked · 1 recorded/i)).toBeInTheDocument();
    // The evidence itself is present in the document for find, reading
    // and assistive technology; the disclosure only changes presentation.
    expect(
      card.getByText(/independent audit sample confirms/i)
    ).toBeInTheDocument();
  });

  it("labels organization-reported results distinctly from independently verified outcomes with evidence links", () => {
    renderImpact(verifiedDataset);
    const verified = cardFor(/verified sample distribution/i);
    expect(
      verified.getAllByText(/independently verified/i).length
    ).toBeGreaterThan(0);
    expect(
      verified.queryByText(/organization-reported/i)
    ).not.toBeInTheDocument();
    // Known quantity rendered with value, unit, status and confidence.
    expect(
      verified.getByText(/1,200 household kits \(confirmed, confidence: high\)/)
    ).toBeInTheDocument();
    // Evidence disclosure: claim, source, verification and external link.
    expect(
      verified.getByText(/independent audit sample confirms/i)
    ).toBeInTheDocument();
    expect(
      verified.getAllByText(/world food programme/i).length
    ).toBeGreaterThan(0);
    expect(
      verified.getByRole("link", { name: /original reference \(external\)/i })
    ).toHaveAttribute("href", "https://example.org/independent-audit");
    expect(verified.getByText(/distribution gaps remain/i)).toBeInTheDocument();
    expect(
      verified.getByText(
        /labelled independently verified and links to the evidence/i
      )
    ).toBeInTheDocument();
    // Evidence trail is inspectable: claim, source attribution, scope,
    // evidence verification/confidence and both dates.
    expect(verified.getByText("Evidence trail")).toBeInTheDocument();
    expect(verified.getByText(/source publisher:\s*wfp/i)).toBeInTheDocument();
    expect(
      verified.getByText(/geographic scope:\s*sudan/i)
    ).toBeInTheDocument();
    expect(
      verified.getByText(/verification:\s*confirmed/i)
    ).toBeInTheDocument();
    expect(
      verified.getByText(/published 1 may 2026; retrieved 10 june 2026/i)
    ).toBeInTheDocument();
    // Verified card sits under the independently-verified group heading.
    const verifiedHeading = screen.getByRole("heading", {
      name: /verified sample distribution/i,
    });
    expect(
      verifiedHeading.closest("section")?.querySelector("h2")?.textContent
    ).toMatch(/independently verified outcomes/i);

    const reported = cardFor(/emergency food assistance in sudan/i);
    expect(
      reported.getAllByText(/organization-reported/i).length
    ).toBeGreaterThan(0);
    // No independently-verified badge on the organization-reported card
    // (the phrase may appear only in its no-evidence limitation).
    expect(
      reported.queryByText("Independently verified")
    ).not.toBeInTheDocument();
  });

  it("find keeps matching records under their evidence-trail group heading and hides hit-less groups; clearing restores all groups", async () => {
    const user = userEvent.setup();
    renderImpact(verifiedDataset);
    const input = screen.getByRole("searchbox", {
      name: /find within listed impact records/i,
    });
    await user.type(input, "verified sample distribution");
    cardFor(/verified sample distribution/i);
    expect(
      screen
        .getByRole("heading", { name: /verified sample distribution/i })
        .closest("section")
        ?.querySelector("h2")?.textContent
    ).toMatch(/independently verified outcomes/i);
    expect(
      screen.queryByRole("heading", {
        name: /emergency food assistance in sudan/i,
      })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /organization-reported results/i })
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/1 of 3 impact records shown/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /clear find/i }));
    expect(input).toHaveValue("");
    expect(
      screen.getByRole("heading", {
        name: /emergency food assistance in sudan/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /organization-reported results/i })
    ).toBeInTheDocument();
  });

  it("keeps evidence-group numbering stable when find hides earlier groups", async () => {
    const user = userEvent.setup();
    renderImpact(verifiedDataset);
    const input = screen.getByRole("searchbox", {
      name: /find within listed impact records/i,
    });
    // The organization-reported group is second in presentation order;
    // hiding the first group must not renumber it to 01.
    await user.type(input, "shelter assistance ukraine");
    expect(screen.getByText(/evidence group 02/i)).toBeInTheDocument();
    expect(screen.queryByText(/evidence group 01/i)).not.toBeInTheDocument();
  });

  it("find with no matches explains that no listed record matches — never absence of need — and clearing restores the groups", async () => {
    const user = userEvent.setup();
    renderImpact(verifiedDataset);
    const input = screen.getByRole("searchbox", {
      name: /find within listed impact records/i,
    });
    await user.type(input, "zzznoresultterm");
    expect(
      screen.getByRole("heading", {
        name: /no impact records match your find/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/no listed impact record matches/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/not evidence that there is no need/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /verified sample distribution/i })
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /clear find/i }));
    expect(
      screen.getByRole("heading", {
        name: /emergency food assistance in sudan/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /organization-reported results/i })
    ).toBeInTheDocument();
  });

  it("states that clicks and pledges are never presented as aid delivered, and merchandises no outcome counters", () => {
    renderImpact();
    expect(
      screen.getByText(/never presented as aid delivered/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/lives saved/i)).not.toBeInTheDocument();
  });

  it("shows an honest empty state when no impact records exist", () => {
    renderImpact({ ...sampleDataset, impactRecords: [] });
    expect(screen.getAllByText(/no impact records/i).length).toBeGreaterThan(0);
    expect(
      screen.getAllByRole("link", { name: /stories/i }).length
    ).toBeGreaterThan(0);
  });

  it("cautions on a verified-labelled record with no evidence and labels stale records stale", () => {
    const edgeDataset: DomainDataset = {
      ...sampleDataset,
      impactRecords: [
        {
          ...verifiedImpact,
          id: "impact-verified-no-evidence",
          programmeName: "Verified label without evidence (sample)",
          evidenceIds: [],
          attribution: {
            ...verifiedImpact.attribution,
            reviewedAt: "2026-03-02T00:00:00.000Z",
          },
        },
      ],
    };
    renderImpact(edgeDataset);
    const card = cardFor(/verified label without evidence/i);
    expect(
      card.getAllByText(/no evidence linked — not independently verified/i)
        .length
    ).toBeGreaterThan(0);
    expect(
      card.getAllByText(/no evidence references are recorded for this result/i)
        .length
    ).toBeGreaterThan(0);
    // Not conflated with verified outcomes: no verified badge, and the
    // card lives under the no-linked-evidence group, not the verified one.
    expect(card.queryByText("Independently verified")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", {
        name: /independently verified outcomes/i,
      })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /no linked evidence/i })
    ).toBeInTheDocument();
    // A verified label without resolvable evidence is counted as no
    // linked evidence, never as a verified record.
    expect(summaryTile("Verified records")).toHaveTextContent("0");
    expect(summaryTile("Organization-reported")).toHaveTextContent("0");
    expect(summaryTile("Linked evidence")).toHaveTextContent("0 / 1");
    expect(card.getAllByText(/this record is stale/i).length).toBeGreaterThan(
      0
    );
    expect(card.getAllByText(/freshness:\s*stale/i).length).toBeGreaterThan(0);
  });

  it("treats a verified-labelled record whose evidence references do not resolve as having no linked evidence", () => {
    const unresolvedDataset: DomainDataset = {
      ...sampleDataset,
      impactRecords: [
        {
          ...verifiedImpact,
          id: "impact-verified-unresolved",
          programmeName: "Verified label unresolved evidence (sample)",
          evidenceIds: ["ev-does-not-exist"],
        },
      ],
    };
    renderImpact(unresolvedDataset);
    const card = cardFor(/verified label unresolved evidence/i);
    expect(
      card.getAllByText(/no evidence linked — not independently verified/i)
        .length
    ).toBeGreaterThan(0);
    expect(card.getAllByText(/could not be resolved/i).length).toBeGreaterThan(
      0
    );
    expect(card.queryByText("Independently verified")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", {
        name: /independently verified outcomes/i,
      })
    ).not.toBeInTheDocument();
    expect(
      card.queryByText(/links to the evidence shown/i)
    ).not.toBeInTheDocument();
  });

  it("keeps an organization-reported record organization-reported even when evidence is linked", () => {
    const reportedWithEvidence: DomainDataset = {
      ...verifiedDataset,
      impactRecords: [
        {
          ...verifiedImpact,
          id: "impact-reported-with-evidence",
          programmeName: "Reported with linked evidence (sample)",
          verificationStatus: "organization-reported",
          evidenceIds: ["ev-impact-sample"],
        },
      ],
    };
    renderImpact(reportedWithEvidence);
    const card = cardFor(/reported with linked evidence/i);
    expect(card.getByText("Organization-reported")).toBeInTheDocument();
    expect(card.queryByText("Independently verified")).not.toBeInTheDocument();
    expect(
      card.getByText(/not verified by an independent source/i)
    ).toBeInTheDocument();
    // Linked evidence is shown with its own status; it does not upgrade
    // the record's presentation.
    expect(
      card.getByText(/independent audit sample confirms/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", {
        name: /independently verified outcomes/i,
      })
    ).not.toBeInTheDocument();
  });

  it("keeps funds requested, pledged, received and assistance delivered strictly distinct", () => {
    renderImpact();
    expect(
      screen.getByText(
        /funds requested, funds pledged, funds received and assistance delivered are distinct measures/i
      )
    ).toBeInTheDocument();

    const fundingDataset: DomainDataset = {
      ...sampleDataset,
      impactRecords: [
        {
          ...verifiedImpact,
          id: "impact-reported-funding",
          programmeName: "Reported funding sample (sample)",
          category: "reported-funding",
          verificationStatus: "organization-reported",
          evidenceIds: [],
          result: {
            value: null,
            unit: null,
            status: "unknown",
            confidence: "low",
          },
        },
      ],
    };
    renderImpact(fundingDataset);
    const card = cardFor(/reported funding sample/i);
    expect(card.getAllByText(/reported funding/i).length).toBeGreaterThan(0);
    expect(
      card.getByText(/not, by itself, assistance delivered/i)
    ).toBeInTheDocument();
    expect(
      card.getByText(/unknown — quantity not recorded/i)
    ).toBeInTheDocument();
    expect(
      card.queryByText(/assistance delivered \(/i)
    ).not.toBeInTheDocument();
  });
});
