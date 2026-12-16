import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { sampleDataset } from "../../domain";
import type { DomainDataset } from "../../domain";
import DonatePage from "./DonatePage";

const NOW = new Date("2026-06-15T12:00:00.000Z");

/** Test-only dataset with specific (non-homepage) verified destinations. */
const specificDataset: DomainDataset = {
  ...sampleDataset,
  donationAppeals: sampleDataset.donationAppeals.map((appeal) => {
    if (appeal.id === "appeal-wfp-sudan")
      return {
        ...appeal,
        officialDestinationUrl: "https://www.wfp.org/donate",
      };
    if (appeal.id === "appeal-unhcr-ukraine")
      return {
        ...appeal,
        officialDestinationUrl: "https://www.unhcr.org/donate",
      };
    return appeal;
  }),
};

function renderPage(
  dataset: DomainDataset = specificDataset,
  now: Date = NOW,
  route = "/donate"
) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <DonatePage dataset={dataset} now={now} />
    </MemoryRouter>
  );
}

function appealHeadings(): string[] {
  return screen
    .queryAllByRole("heading", { level: 3 })
    .map((h) => h.textContent ?? "");
}

function externalDonateLinks(): HTMLAnchorElement[] {
  return screen
    .queryAllByRole("link", { name: /Donate through/i })
    .filter(
      (el) => el.getAttribute("target") === "_blank"
    ) as HTMLAnchorElement[];
}

describe("donation discovery page", () => {
  it("lists only eligible sample appeals with sample labelling and the no-payment disclosure, requiring no account", () => {
    const { container } = renderPage();
    expect(
      screen.getByRole("heading", { level: 1, name: /donate/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/sample data/i)).toBeInTheDocument();
    expect(
      screen.getByText(/SAVE THE WORLD does not collect or process donations/i)
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(
        /Donations are processed by the organization, never by SAVE THE WORLD/
      ).length
    ).toBeGreaterThan(0);
    expect(appealHeadings().join(" | ")).toContain("WFP emergency appeal");
    expect(appealHeadings().join(" | ")).toContain("UNHCR Ukraine appeal");
    expect(externalDonateLinks()).toHaveLength(2);
    expect(externalDonateLinks().map((a) => a.getAttribute("href"))).toEqual(
      expect.arrayContaining([
        "https://www.wfp.org/donate",
        "https://www.unhcr.org/donate",
      ])
    );
    expect(
      externalDonateLinks().every(
        (a) =>
          a.getAttribute("rel") === "noopener noreferrer" &&
          a.getAttribute("target") === "_blank"
      )
    ).toBe(true);
    expect(screen.getAllByText(/Destination last checked:/i).length).toBe(2);
    // The paused, unverified fictional appeal is never presented here:
    // no title, no destination link.
    expect(
      screen.queryByText(/Example Collective appeal/)
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Donate through Example/i })
    ).not.toBeInTheDocument();
    expect(
      container.querySelector('a[href="https://example.org/donate"]')
    ).toBeNull();
    // No payment collection UI and no account gate.
    expect(
      screen.queryByLabelText(/card number|credit card/i)
    ).not.toBeInTheDocument();
    expect(container.querySelector('input[type="password"]')).toBeNull();
    expect(
      screen.queryByRole("button", { name: /pay|check ?out/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/create an account|sign in to donate/i)
    ).not.toBeInTheDocument();
  });

  it("searches appeals by text", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.type(
      screen.getByRole("searchbox", { name: /search donation appeals/i }),
      "Ukraine"
    );
    expect(appealHeadings()).toHaveLength(1);
    expect(appealHeadings()[0]).toContain("UNHCR Ukraine appeal");
  });

  it("filters by crisis and by organization", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.selectOptions(
      screen.getByLabelText(/^Crisis$/i),
      "crisis-sudan-conflict"
    );
    expect(appealHeadings()).toHaveLength(1);
    expect(appealHeadings()[0]).toContain("WFP emergency appeal");

    await user.selectOptions(screen.getByLabelText(/^Crisis$/i), "");
    await user.selectOptions(
      screen.getByLabelText(/^Organization$/i),
      "org-unhcr"
    );
    expect(appealHeadings()).toHaveLength(1);
    expect(appealHeadings()[0]).toContain("UNHCR Ukraine appeal");
  });

  it("filters by appeal type and trust classification, shows an honest empty state, and clear-filters restores all", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(
      screen.getByRole("checkbox", { name: /Emergency response/ })
    );
    expect(appealHeadings()).toHaveLength(0);
    expect(screen.getByText(/No donation appeals match/i)).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /clear.*(search|filter)/i })
    );
    expect(appealHeadings()).toHaveLength(2);

    // Uncheck the only present trust classification (VERIFIED).
    await user.click(screen.getByRole("checkbox", { name: /^VERIFIED$/ }));
    expect(appealHeadings()).toHaveLength(0);
    expect(screen.getByText(/No donation appeals match/i)).toBeInTheDocument();
  });

  it("withdraws every appeal once trust assessments expire (expiry-aware eligibility)", () => {
    renderPage(sampleDataset, new Date("2027-01-01T12:00:00.000Z"));
    expect(appealHeadings()).toHaveLength(0);
    expect(externalDonateLinks()).toHaveLength(0);
    expect(
      screen.getAllByText(/No eligible donation appeals are listed/i).length
    ).toBeGreaterThan(0);
  });

  it("never lists an active appeal from an UNVERIFIED organization, even with a verified destination", () => {
    const dataset: DomainDataset = {
      ...specificDataset,
      donationAppeals: specificDataset.donationAppeals.map((appeal) =>
        appeal.id === "appeal-example-collective"
          ? {
              ...appeal,
              status: "active" as const,
              destinationVerificationStatus: "verified" as const,
              destinationLastCheckedAt: "2026-06-12T00:00:00.000Z",
            }
          : appeal
      ),
    };
    const { container } = renderPage(dataset);
    expect(appealHeadings()).toHaveLength(2);
    expect(
      screen.queryByText(/Example Collective appeal/)
    ).not.toBeInTheDocument();
    expect(
      container.querySelector('a[href="https://example.org/donate"]')
    ).toBeNull();
  });

  it("explains that unverifiable or unavailable destinations are withdrawn, not promoted", () => {
    renderPage();
    expect(
      screen.getByText(
        /cannot be verified|not be verified.*withdrawn|withdrawn/i
      )
    ).toBeInTheDocument();
  });
});

describe("donation discovery shareable state (ticket 33)", () => {
  it("deep link restores search text and appeal-type facet", () => {
    renderPage(
      specificDataset,
      NOW,
      "/donate?q=ukraine&appeal=emergency-response"
    );
    expect(
      screen.getByRole("searchbox", { name: /search donation appeals/i })
    ).toHaveValue("ukraine");
    expect(appealHeadings()).toHaveLength(1);
    expect(appealHeadings()[0]).toContain("UNHCR Ukraine appeal");
  });

  it("present-but-empty appeal param is an explicit empty selection with panel clear", async () => {
    const user = userEvent.setup();
    renderPage(specificDataset, NOW, "/donate?appeal=");
    expect(appealHeadings()).toHaveLength(0);
    expect(screen.getByText(/No donation appeals match/i)).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: /clear.*(search|filter)/i })
    );
    expect(appealHeadings()).toHaveLength(2);
  });

  it("ignores invalid trust values on parse", () => {
    renderPage(specificDataset, NOW, "/donate?trust=BOGUS,VERIFIED");
    expect(screen.getByRole("checkbox", { name: /^VERIFIED$/ })).toBeChecked();
    expect(
      screen.getByRole("checkbox", {
        name: /^REVIEWED( \(no eligible appeals\))?$/,
      })
    ).not.toBeChecked();
    expect(appealHeadings()).toHaveLength(2);
  });
});

describe("donation discovery shareable state — unknown crisis id (ticket 33)", () => {
  it("unknown crisis id in URL yields honest zero-match state with panel clear", async () => {
    const user = userEvent.setup();
    renderPage(specificDataset, NOW, "/donate?crisis=no-such-crisis");
    expect(appealHeadings()).toHaveLength(0);
    expect(screen.getByText(/No donation appeals match/i)).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: /clear.*(search|filter)/i })
    );
    expect(appealHeadings()).toHaveLength(2);
  });
});

describe("homepage-only destinations withheld (ticket 24)", () => {
  it("seed homepage destinations fail closed: no appeals, no donation links, explicit reason", () => {
    renderPage(sampleDataset);
    expect(appealHeadings()).toHaveLength(0);
    expect(externalDonateLinks()).toHaveLength(0);
    expect(
      screen.getAllByText(/No eligible donation appeals are listed/i).length
    ).toBeGreaterThan(0);
    expect(screen.getAllByText(/generic homepage/i).length).toBeGreaterThan(0);
  });
});
