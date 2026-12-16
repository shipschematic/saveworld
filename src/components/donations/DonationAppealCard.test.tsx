import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { sampleDataset } from "../../domain";
import type { DomainDataset } from "../../domain";
import DonationAppealCard from "./DonationAppealCard";
import { getEligibleDonationAppealEntries } from "./donation-discovery";

const NOW = new Date("2026-06-15T12:00:00.000Z");

// Test-only specific destinations: seed appeals record the organizations'
// generic homepages, which ticket #24 withholds as donation destinations.
const specificDataset: DomainDataset = {
  ...sampleDataset,
  donationAppeals: sampleDataset.donationAppeals.map((appeal) =>
    appeal.id === "appeal-wfp-sudan"
      ? { ...appeal, officialDestinationUrl: "https://www.wfp.org/donate" }
      : appeal.id === "appeal-unhcr-ukraine"
        ? { ...appeal, officialDestinationUrl: "https://www.unhcr.org/donate" }
        : appeal
  ),
};

function entryFor(dataset: DomainDataset, appealId: string) {
  const entry = getEligibleDonationAppealEntries(dataset, NOW).find(
    (e) => e.appeal.id === appealId
  );
  if (!entry) throw new Error(`no eligible entry for ${appealId}`);
  const sourcesById = new Map(dataset.sources.map((s) => [s.id, s]));
  return render(
    <MemoryRouter>
      <DonationAppealCard entry={entry} sourcesById={sourcesById} now={NOW} />
    </MemoryRouter>
  );
}

describe("DonationAppealCard", () => {
  it("shows title, purpose, appeal type, operating organization and crisis links, and a separate trust badge", () => {
    entryFor(specificDataset, "appeal-wfp-sudan");
    expect(
      screen.getByRole("heading", {
        name: /WFP emergency appeal for Sudan/i,
      })
    ).toBeInTheDocument();
    expect(screen.getByText(/Emergency response/)).toBeInTheDocument();
    expect(screen.getByText(/Food assistance through WFP/)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "World Food Programme" })
    ).toHaveAttribute("href", "/organizations/world-food-programme");
    expect(
      screen.getByRole("link", { name: /^Sudan conflict \(sample record\)$/ })
    ).toHaveAttribute("href", "/crises/sudan-conflict");
    expect(screen.getByText(/^Trust: VERIFIED/)).toBeInTheDocument();
    expect(
      screen.getByText(/Trust classification describes the organization only/i)
    ).toBeInTheDocument();
  });

  it("renders the official external destination with verification status, last-checked date, and the no-payment disclosure", () => {
    const { container } = entryFor(specificDataset, "appeal-wfp-sudan");
    const cta = screen.getByRole("link", {
      name: /Donate through World Food Programme/i,
    });
    expect(cta).toHaveAttribute("href", "https://www.wfp.org/donate");
    expect(cta).toHaveAttribute("target", "_blank");
    expect(cta.getAttribute("rel")).toContain("noopener");
    expect(cta.getAttribute("rel")).toContain("noreferrer");
    expect(container.textContent).toMatch(/Destination verification: Verified/);
    expect(screen.getByText(/Destination last checked:/)).toBeInTheDocument();
    expect(container.textContent).toMatch(/12 June 2026/);
    expect(
      screen.getAllByText(
        /Donations are processed by the organization, never by SAVE THE WORLD/
      )
    ).toHaveLength(1);
    // No payment collection UI anywhere on the card.
    expect(
      screen.queryByLabelText(/card number|credit card/i)
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /pay/i })
    ).not.toBeInTheDocument();
  });

  it("links to the organization's own reporting (external)", () => {
    entryFor(specificDataset, "appeal-wfp-sudan");
    const reporting = screen.getByRole("link", {
      name: /Organization reporting/i,
    });
    expect(reporting).toHaveAttribute("href", "https://www.wfp.org/");
    expect(reporting).toHaveAttribute("target", "_blank");
    expect(reporting.getAttribute("rel")).toContain("noopener");
  });

  it("shows attribution source and freshness", () => {
    entryFor(specificDataset, "appeal-wfp-sudan");
    expect(screen.getByText(/Freshness:/)).toBeInTheDocument();
    expect(screen.getAllByText(/World Food Programme/i).length).toBeGreaterThan(
      0
    );
  });

  it("renders unknown funds as not published/unknown, never 0, each on its own labelled line", () => {
    const { container } = entryFor(specificDataset, "appeal-wfp-sudan");
    for (const label of [
      /Funds requested:/,
      /Funds pledged:/,
      /Funds received:/,
      /Assistance delivered:/,
    ]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
    expect(
      screen.getAllByText(/Not published \/ unknown/).length
    ).toBeGreaterThanOrEqual(3);
    expect(container.textContent).not.toMatch(/\b0\s*(USD|EUR|GBP)?\b/);
  });

  it("distinguishes requested, pledged, received, and assistance delivered when reported", () => {
    const dataset: DomainDataset = {
      ...specificDataset,
      donationAppeals: specificDataset.donationAppeals.map((appeal) =>
        appeal.id === "appeal-wfp-sudan"
          ? {
              ...appeal,
              funding: {
                requested: {
                  amount: 1000000,
                  currency: "USD",
                  status: "confirmed" as const,
                  confidence: "medium" as const,
                },
                pledged: {
                  amount: 250000,
                  currency: "USD",
                  status: "confirmed" as const,
                  confidence: "medium" as const,
                },
                received: {
                  amount: 100000,
                  currency: "USD",
                  status: "confirmed" as const,
                  confidence: "medium" as const,
                },
                assistanceDelivered: {
                  description: "Food parcels delivered",
                  quantity: {
                    value: 5000,
                    unit: "parcels",
                    status: "confirmed" as const,
                    confidence: "medium" as const,
                  },
                },
              },
            }
          : appeal
      ),
    };
    entryFor(dataset, "appeal-wfp-sudan");
    const lines = screen
      .getAllByRole("listitem")
      .map((li) => li.textContent ?? "")
      .join("\n");
    expect(lines).toMatch(/Funds requested:.*1,000,000 USD/s);
    expect(lines).toMatch(/Funds pledged:.*250,000 USD/s);
    expect(lines).toMatch(/Funds received:.*100,000 USD/s);
    expect(lines).toMatch(
      /Assistance delivered:.*Food parcels delivered.*5,000 parcels/s
    );
  });

  it("withholds the donation CTA when the destination is only the organization homepage (ticket 24)", () => {
    const base = getEligibleDonationAppealEntries(specificDataset, NOW).find(
      (e) => e.appeal.id === "appeal-wfp-sudan"
    );
    if (!base) throw new Error("expected eligible entry");
    const entry = {
      ...base,
      appeal: {
        ...base.appeal,
        officialDestinationUrl: "https://www.wfp.org/",
      },
    };
    const sourcesById = new Map(specificDataset.sources.map((s) => [s.id, s]));
    render(
      <MemoryRouter>
        <DonationAppealCard entry={entry} sourcesById={sourcesById} now={NOW} />
      </MemoryRouter>
    );
    expect(
      screen.queryByRole("link", { name: /Donate through/i })
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/Donation destination withheld/i)
    ).toBeInTheDocument();
  });
});
