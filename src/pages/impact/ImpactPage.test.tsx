import { render, screen, within } from "@testing-library/react";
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

    // Seed page contains no independently-verified claim at all.
    expect(
      screen.queryByText(/independently verified/i)
    ).not.toBeInTheDocument();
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

    const reported = cardFor(/emergency food assistance in sudan/i);
    expect(
      reported.getAllByText(/organization-reported/i).length
    ).toBeGreaterThan(0);
    expect(
      reported.queryByText(/independently verified/i)
    ).not.toBeInTheDocument();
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
      card.getByText(
        /no evidence references are recorded — treat with caution/i
      )
    ).toBeInTheDocument();
    expect(
      card.getByText(/no evidence references are recorded for this result/i)
    ).toBeInTheDocument();
    expect(card.getAllByText(/this record is stale/i).length).toBeGreaterThan(
      0
    );
    expect(card.getAllByText(/freshness:\s*stale/i).length).toBeGreaterThan(0);
  });
});
