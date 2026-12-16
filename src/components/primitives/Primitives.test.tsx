import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { sampleDataset } from "../../domain";
import TrustBadge from "../organizations/TrustBadge";
import VerificationBadge from "../stories/VerificationBadge";
import { CautionNote, ContentsNav, Reveal, StatusBadge } from "./Primitives";
import { statusBadgeClass } from "./status-styles";

describe("shared primitives (ticket 37)", () => {
  it("CautionNote renders as a note with the unified caution styling", () => {
    render(<CautionNote className="mt-3">Sample data — not live.</CautionNote>);
    const note = screen.getByRole("note");
    expect(note).toHaveTextContent("Sample data — not live.");
    expect(note.className).toContain("border-caution-border");
    expect(note.className).toContain("bg-caution-bg");
    expect(note.className).toContain("text-caution-text");
    expect(note.className).toContain("mt-3");
  });

  it("StatusBadge renders tone token classes for each semantic tone", () => {
    const { rerender } = render(
      <StatusBadge tone="verified">Verified</StatusBadge>
    );
    expect(screen.getByText("Verified").className).toContain("bg-verified-bg");
    rerender(<StatusBadge tone="attention">Attention</StatusBadge>);
    expect(screen.getByText("Attention").className).toContain(
      "bg-attention-bg"
    );
    rerender(
      <StatusBadge tone="stale" variant="soft">
        Stale
      </StatusBadge>
    );
    expect(screen.getByText("Stale").className).toContain("bg-stale-bg");
    rerender(<StatusBadge tone="expired">Expired</StatusBadge>);
    expect(screen.getByText("Expired").className).toContain("bg-expired-bg");
  });

  it("statusBadgeClass is the single source for soft neutral/stale badges", () => {
    expect(statusBadgeClass("neutral", "soft")).toContain("bg-neutral-bg");
    expect(statusBadgeClass("stale", "soft")).toContain("bg-stale-bg");
    expect(statusBadgeClass("neutral", "soft")).not.toContain("border");
  });

  it("TrustBadge and VerificationBadge share the verified/attention tones", () => {
    const verified = sampleDataset.trustAssessments.find(
      (a) => a.organizationId === "org-wfp"
    );
    if (!verified || verified.classification !== "VERIFIED") {
      throw new Error("sample WFP assessment missing");
    }
    const { rerender } = render(
      <TrustBadge
        assessment={verified}
        now={new Date("2026-06-15T12:00:00.000Z")}
      />
    );
    expect(screen.getByText(/Trust: VERIFIED/).className).toContain(
      "bg-verified-bg"
    );
    rerender(<VerificationBadge status="organization-reported" />);
    expect(screen.getByText(/organization-reported/i).className).toContain(
      "bg-attention-bg"
    );
  });

  it("ContentsNav links to each in-page section by fragment", () => {
    render(
      <>
        <ContentsNav
          items={[
            { id: "mission-heading", label: "Mission" },
            { id: "principles-heading", label: "Product principles" },
          ]}
        />
        <section aria-labelledby="mission-heading">
          <h2 id="mission-heading">Mission</h2>
        </section>
      </>
    );
    const nav = screen.getByRole("navigation", { name: /on this page/i });
    expect(screen.getByRole("link", { name: "Mission" })).toHaveAttribute(
      "href",
      "#mission-heading"
    );
    expect(
      screen.getByRole("link", { name: "Product principles" })
    ).toHaveAttribute("href", "#principles-heading");
    expect(nav).toBeInTheDocument();
  });

  it("Reveal is opt-in, staggered and content-first", () => {
    const { container } = render(
      <Reveal index={2} className="mt-4">
        <p>Readable without animation</p>
      </Reveal>
    );
    const wrapper = container.firstElementChild;
    expect(wrapper).toHaveAttribute("data-reveal");
    expect(wrapper).toHaveClass("mt-4");
    expect(wrapper).toHaveStyle({ "--reveal-i": "2" });
    expect(screen.getByText("Readable without animation")).toBeVisible();
  });
});
