import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { sampleDataset } from "../../domain";
import type { DomainDataset } from "../../domain";
import OpportunitiesDirectoryPage from "./OpportunitiesDirectoryPage";

const now = new Date("2026-06-15T12:00:00.000Z");

function renderDirectory(
  dataset: DomainDataset = sampleDataset,
  route = "/opportunities"
) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <OpportunitiesDirectoryPage dataset={dataset} now={now} />
    </MemoryRouter>
  );
}

describe("opportunities directory landmark", () => {
  it("renders no nested <main> (the shell owns the main landmark)", async () => {
    const { container } = renderDirectory();
    expect(
      await screen.findByRole("heading", { level: 1, name: /opportunities/i })
    ).toBeInTheDocument();
    expect(container.querySelectorAll("main")).toHaveLength(0);
  });
});

function detailLinks(): HTMLAnchorElement[] {
  return screen
    .queryAllByRole("link")
    .filter((el) =>
      /^\/opportunities\/[^/]+$/.test(el.getAttribute("href") ?? "")
    ) as HTMLAnchorElement[];
}

function cardFor(titlePart: string): HTMLElement {
  const link = detailLinks().find((el) =>
    (el.textContent ?? "").includes(titlePart)
  );
  expect(link, `detail link for ${titlePart}`).toBeDefined();
  const card = link!.closest("li") ?? link!.parentElement;
  expect(card).not.toBeNull();
  return card as HTMLElement;
}

function syntheticDataset(): DomainDataset {
  const seed = sampleDataset.opportunities[0];
  return {
    ...sampleDataset,
    opportunities: [
      ...sampleDataset.opportunities,
      {
        ...seed,
        id: "opp-closed-synthetic",
        slug: "closed-logistics-synthetic",
        title: "Closed logistics role (synthetic)",
        status: "closed" as const,
      },
      {
        ...seed,
        id: "opp-unverified-synthetic",
        slug: "unverified-org-role-synthetic",
        title: "Unverified organization role (synthetic)",
        organizationId: "org-example-collective",
      },
    ],
  };
}

describe("Contribution Exchange directory", () => {
  it("lists seed opportunities with trust, type/mode labels, org and crisis links, last-checked and external CTAs", () => {
    renderDirectory();
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /contribution exchange|opportunities/i,
      })
    ).toBeInTheDocument();
    expect(screen.getByText(/sample data/i)).toBeInTheDocument();

    const names = detailLinks().map((el) => el.textContent?.trim() ?? "");
    expect(names).toHaveLength(3);
    expect(names.join(" | ")).toMatch(/Healthcare expertise/);
    expect(names.join(" | ")).toMatch(/Logistics support/);
    expect(names.join(" | ")).toMatch(/Shelter support/);

    // Alphabetical, explicitly not a ranking.
    expect(screen.getByText(/alphabetical/i)).toBeInTheDocument();
    expect(
      screen.getByText(
        /no organization can purchase trust or a favourable ranking/i
      )
    ).toBeInTheDocument();

    // Type and participation-mode labels rendered for seed reality.
    expect(screen.getAllByText(/Logistics/).length).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/Professional expertise/).length
    ).toBeGreaterThan(0);
    expect(screen.getAllByText(/Remote volunteering/).length).toBeGreaterThan(
      0
    );
    expect(screen.getAllByText(/Remote/).length).toBeGreaterThanOrEqual(3);

    // Organization links + trust badges.
    const orgLinks = screen
      .queryAllByRole("link")
      .filter((el) =>
        /^\/organizations\/[^/]+$/.test(el.getAttribute("href") ?? "")
      );
    expect(orgLinks.map((el) => el.textContent)).toEqual(
      expect.arrayContaining([
        expect.stringContaining("World Food Programme"),
        expect.stringContaining("Médecins Sans Frontières"),
        expect.stringContaining("UNHCR"),
      ])
    );
    expect(screen.getAllByText(/^Trust: (VERIFIED|REVIEWED)/)).toHaveLength(3);

    // Crisis links.
    const crisisLinks = screen
      .queryAllByRole("link")
      .filter((el) => /^\/crises\/[^/]+$/.test(el.getAttribute("href") ?? ""));
    expect(crisisLinks.length).toBeGreaterThanOrEqual(3);

    // Last-checked dates from the seed.
    expect(screen.getAllByText(/12 June 2026/).length).toBeGreaterThanOrEqual(
      2
    );
    expect(screen.getByText(/11 June 2026/)).toBeInTheDocument();

    // Ticket 24: seed opportunities record only the organizations' generic
    // homepages as application destinations (and no closing dates), so the
    // external CTAs are withheld with explicit reasons — zero misleading
    // CTAs. Eligible-branch CTA rendering is proven in the detail tests.
    expect(
      screen.queryAllByRole("link", {
        name: /apply through|view opportunity through/i,
      })
    ).toHaveLength(0);
    expect(
      screen.getAllByText(/generic homepage/i).length
    ).toBeGreaterThanOrEqual(3);
    expect(
      screen.getByText(/No application is collected by this platform/i)
    ).toBeInTheDocument();

    // No in-platform sign-up, payment, or application submission.
    expect(
      screen.queryByRole("link", { name: /sign up|create account|log in/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: /submit application|pay|donate now/i,
      })
    ).not.toBeInTheDocument();
  });

  it("searches by title/skill text", async () => {
    const user = userEvent.setup();
    renderDirectory();
    await user.type(
      screen.getByRole("searchbox", { name: /search opportunities/i }),
      "shelter"
    );
    const names = detailLinks().map((el) => el.textContent ?? "");
    expect(names).toHaveLength(1);
    expect(names[0]).toMatch(/Shelter/);
  });

  it("filters by type checkbox", async () => {
    const user = userEvent.setup();
    renderDirectory();
    await user.click(screen.getByRole("checkbox", { name: /^Logistics$/i }));
    const names = detailLinks().map((el) => el.textContent ?? "");
    expect(names).toHaveLength(1);
    expect(names[0]).toMatch(/Logistics/);
  });

  it("filters by participation mode checkbox", async () => {
    const user = userEvent.setup();
    renderDirectory();
    await user.click(screen.getByRole("checkbox", { name: /^Remote$/i }));
    expect(detailLinks()).toHaveLength(3);
    await user.click(
      screen.getByRole("checkbox", {
        name: /^In person( \(no records in dataset\))?$/i,
      })
    );
    // Within a facet, checked values combine as OR: remote still matches.
    expect(detailLinks()).toHaveLength(3);
    await user.click(screen.getByRole("checkbox", { name: /^Remote$/i }));
    expect(detailLinks()).toHaveLength(0);
  });

  it("filters by crisis and organization selects", async () => {
    const user = userEvent.setup();
    renderDirectory();
    await user.selectOptions(
      screen.getByLabelText(/^crisis$/i),
      "crisis-gaza-emergency"
    );
    expect(detailLinks().map((el) => el.textContent)).toHaveLength(1);
    expect(detailLinks()[0].textContent).toMatch(/Healthcare/);
    await user.selectOptions(screen.getByLabelText(/^crisis$/i), "");
    await user.selectOptions(
      screen.getByLabelText(/^organization$/i),
      "org-unhcr"
    );
    expect(detailLinks()).toHaveLength(1);
    expect(detailLinks()[0].textContent).toMatch(/Shelter/);
  });

  it("filters by skill and location text", async () => {
    const user = userEvent.setup();
    renderDirectory();
    await user.type(screen.getByLabelText(/^skill$/i), "clinical");
    expect(detailLinks()).toHaveLength(1);
    expect(detailLinks()[0].textContent).toMatch(/Healthcare/);
    await user.clear(screen.getByLabelText(/^skill$/i));
    await user.type(screen.getByLabelText(/^location$/i), "remote");
    expect(detailLinks()).toHaveLength(3);
  });

  it("closed opportunities are hidden by default and flagged without CTA when status filter includes closed", async () => {
    const user = userEvent.setup();
    renderDirectory(syntheticDataset());
    expect(
      detailLinks()
        .map((el) => el.textContent)
        .join(" ")
    ).not.toMatch(/Closed logistics role/);
    await user.click(screen.getByRole("checkbox", { name: /^Closed$/i }));
    const card = cardFor("Closed logistics role");
    expect(within(card).getAllByText(/Closed/).length).toBeGreaterThan(0);
    expect(
      within(card).queryByRole("link", { name: /apply through/i })
    ).not.toBeInTheDocument();
    expect(within(card).getByText(/last checked/i)).toBeInTheDocument();
  });

  it("unverified-org open opportunities are flagged without CTA", () => {
    renderDirectory(syntheticDataset());
    const card = cardFor("Unverified organization role");
    expect(within(card).getAllByText(/UNVERIFIED/).length).toBeGreaterThan(0);
    expect(
      within(card).queryByRole("link", { name: /apply through/i })
    ).not.toBeInTheDocument();
    expect(
      within(card).getAllByText(/not.*trusted|UNVERIFIED/i).length
    ).toBeGreaterThan(0);
  });

  it("expired trust assessment removes the CTA and flags expiry", () => {
    const expired: DomainDataset = {
      ...sampleDataset,
      trustAssessments: sampleDataset.trustAssessments.map((a) =>
        a.organizationId === "org-wfp"
          ? { ...a, reviewExpiresAt: "2026-06-10T00:00:00.000Z" }
          : a
      ),
    };
    renderDirectory(expired);
    const card = cardFor("Logistics support");
    expect(within(card).getAllByText(/expired/i).length).toBeGreaterThan(0);
    expect(
      within(card).queryByRole("link", { name: /apply through/i })
    ).not.toBeInTheDocument();
    // Other cards are likewise gated here: the MSF seed destination is the
    // organization homepage, so no external CTA is shown (ticket 24).
    const msfCard = cardFor("Healthcare expertise");
    expect(
      within(msfCard).queryByRole("link", { name: /apply through/i })
    ).not.toBeInTheDocument();
    expect(within(msfCard).getByText(/generic homepage/i)).toBeInTheDocument();
  });

  it("shows empty state and clear-filters restores the list", async () => {
    const user = userEvent.setup();
    renderDirectory();
    await user.type(
      screen.getByRole("searchbox", { name: /search opportunities/i }),
      "zzz-no-such-opportunity"
    );
    expect(detailLinks()).toHaveLength(0);
    expect(
      screen.getAllByText(/no opportunities match/i).length
    ).toBeGreaterThan(0);
    await user.click(
      screen.getByRole("button", { name: /clear.*(search|filter)/i })
    );
    expect(detailLinks()).toHaveLength(3);
  });
});

describe("opportunities shareable state (ticket 33)", () => {
  it("deep link restores search text", () => {
    renderDirectory(sampleDataset, "/opportunities?q=shelter");
    expect(
      screen.getByRole("searchbox", { name: /search opportunities/i })
    ).toHaveValue("shelter");
    expect(detailLinks()).toHaveLength(1);
    expect(detailLinks()[0].textContent).toMatch(/Shelter/);
  });

  it("status param selects closed listings only (present param overrides open default)", () => {
    renderDirectory(syntheticDataset(), "/opportunities?status=closed");
    const titles = detailLinks().map((el) => el.textContent ?? "");
    expect(titles).toHaveLength(1);
    expect(titles[0]).toMatch(/Closed logistics role/);
  });

  it("ignores invalid facet values", () => {
    renderDirectory(sampleDataset, "/opportunities?type=bogus");
    expect(detailLinks()).toHaveLength(3);
  });

  it("distinguishes no records in dataset from zero matching filters", () => {
    renderDirectory({ ...sampleDataset, opportunities: [] });
    expect(
      screen.getByText(/No opportunities in this dataset/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/No opportunities match your filters/i)
    ).not.toBeInTheDocument();
  });
});
