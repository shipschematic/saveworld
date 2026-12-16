import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import MethodologyPage from "./MethodologyPage";
import {
  FRESHNESS_AGING_MAX_AGE_DAYS,
  FRESHNESS_CURRENT_MAX_AGE_DAYS,
  TRUST_CLASSIFICATIONS,
} from "../../domain";

function renderMethodology() {
  return render(
    <MemoryRouter initialEntries={["/methodology"]}>
      <MethodologyPage />
    </MemoryRouter>
  );
}

describe("methodology page (ticket 11)", () => {
  it("freshness windows match domain constants (independent literals 30/90)", () => {
    // Pin the constants themselves to the spec literals, then the page to them.
    expect(FRESHNESS_CURRENT_MAX_AGE_DAYS).toBe(30);
    expect(FRESHNESS_AGING_MAX_AGE_DAYS).toBe(90);
    renderMethodology();
    expect(screen.getByText(/within 30 days/i)).toBeInTheDocument();
    expect(screen.getByText(/up to 90 days/i)).toBeInTheDocument();
    expect(screen.getAllByText(/stale/i).length).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/not.*presented as live|never.*live/i)[0]
    ).toBeInTheDocument();
  });

  it("explains every trust class, expiry, separate axes, and no purchase", () => {
    renderMethodology();
    for (const cls of TRUST_CLASSIFICATIONS) {
      expect(screen.getAllByText(new RegExp(cls)).length).toBeGreaterThan(0);
    }
    expect(TRUST_CLASSIFICATIONS).toEqual([
      "VERIFIED",
      "REVIEWED",
      "UNVERIFIED",
    ]);
    expect(
      screen.getByText(/not an endorsement of every programme/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/separate.*trust|trust.*separate/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/cannot purchase|no organization may purchase/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/expired/i)).toBeInTheDocument();
    expect(
      screen.getByText(/UNVERIFIED.*must not.*trusted donation/i)
    ).toBeInTheDocument();
  });

  it("explains Opportunity Gap evidence dimensions, reason codes, and no composite score", () => {
    renderMethodology();
    expect(
      screen.getByRole("heading", { name: /opportunity gap/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/no composite score/i)).toBeInTheDocument();
    expect(
      screen.getAllByText(/never.*ranking|not.*ranking/i)[0]
    ).toBeInTheDocument();
    // Evidence dimensions presented independently (§4.8).
    for (const dim of [
      /severity/i,
      /existing organizational response|response coverage/i,
      /unmet/i,
      /confidence/i,
    ]) {
      expect(screen.getAllByText(dim).length).toBeGreaterThan(0);
    }
    // Reason-code vocabulary from domain/opportunity-gap.ts.
    for (const code of [
      "unmet-requirement-unknown",
      "coverage-unknown",
      "under-addressed",
      "insufficient-evidence",
    ]) {
      expect(screen.getAllByText(new RegExp(code)).length).toBeGreaterThan(0);
    }
    expect(
      screen.getByText(/cannot be confidently assessed/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /low reporting volume.*low humanitarian need|media.*not.*need/i
      )
    ).toBeInTheDocument();
  });

  it("covers editorial, data-status, donation, sources, confidence, limitations, corrections", () => {
    renderMethodology();
    // Editorial visibility not determined solely by media/donations/engagement.
    expect(
      screen.getByText(/not determined solely by media/i)
    ).toBeInTheDocument();
    // Data statuses: unknown is not zero / not absence of need.
    expect(screen.getAllByText(/confirmed/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/estimated/i).length).toBeGreaterThan(0);
    expect(
      screen.getByText(
        /unknown.*never zero|missing data is not zero|unknown means/i
      )
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(/absence of.*need|not absence/i)[0]
    ).toBeInTheDocument();
    // Donation model.
    expect(
      screen.getByText(/processed by the external organization/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/last checked/i)).toBeInTheDocument();
    expect(
      screen.getByText(/never collects donations|does not collect/i)
    ).toBeInTheDocument();
    for (const stage of [
      /requested/i,
      /pledged/i,
      /received/i,
      /assistance delivered/i,
    ]) {
      expect(screen.getAllByText(stage).length).toBeGreaterThan(0);
    }
    // Source categories distinguished.
    expect(screen.getAllByText(/official report/i).length).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/independent reporting/i).length
    ).toBeGreaterThan(0);
    expect(screen.getAllByText(/platform editorial/i).length).toBeGreaterThan(
      0
    );
    // Corrections never silently overwritten; incomplete shown incomplete; current vs historical.
    expect(
      screen.getByText(/never silently overwritten|not silently overwritten/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/incomplete.*incomplete|shown as incomplete/i)
    ).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/coming soon|lorem/i);
    const hrefs = screen
      .getAllByRole("link")
      .map((a) => a.getAttribute("href"));
    expect(hrefs).toContain("/sources");
    expect(hrefs).toContain("/about");
  });
});
