import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { sampleDataset } from "../../domain";
import type { TrustAssessment } from "../../domain";
import TrustBadge from "./TrustBadge";

const beforeExpiry = new Date("2026-06-15T12:00:00.000Z");
const afterExpiry = new Date("2027-01-15T12:00:00.000Z");

function assessmentFor(orgId: string): TrustAssessment {
  const found = sampleDataset.trustAssessments.find(
    (a) => a.organizationId === orgId
  );
  if (!found) throw new Error(`no assessment for ${orgId}`);
  return found;
}

describe("TrustBadge", () => {
  it("shows VERIFIED classification verbatim", () => {
    render(
      <TrustBadge assessment={assessmentFor("org-wfp")} now={beforeExpiry} />
    );
    expect(screen.getByText(/VERIFIED/)).toBeInTheDocument();
    expect(screen.queryByText(/expired/i)).not.toBeInTheDocument();
  });

  it("shows REVIEWED classification verbatim", () => {
    render(
      <TrustBadge assessment={assessmentFor("org-msf")} now={beforeExpiry} />
    );
    expect(screen.getByText(/REVIEWED/)).toBeInTheDocument();
  });

  it("shows UNVERIFIED classification verbatim", () => {
    render(
      <TrustBadge
        assessment={assessmentFor("org-example-collective")}
        now={beforeExpiry}
      />
    );
    expect(screen.getByText(/UNVERIFIED/)).toBeInTheDocument();
  });

  it("downgrades display when assessment expired: original classification kept, expired flagged", () => {
    render(
      <TrustBadge assessment={assessmentFor("org-wfp")} now={afterExpiry} />
    );
    expect(screen.getByText(/VERIFIED/)).toBeInTheDocument();
    expect(screen.getByText(/expired/i)).toBeInTheDocument();
  });

  it("no assessment on record renders UNVERIFIED with explanation, never a trusted badge", () => {
    render(<TrustBadge assessment={null} now={beforeExpiry} />);
    expect(screen.getByText(/UNVERIFIED/)).toBeInTheDocument();
    expect(screen.getByText(/no trust assessment/i)).toBeInTheDocument();
    expect(screen.queryByText(/^Trust: VERIFIED/)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Trust: REVIEWED/)).not.toBeInTheDocument();
  });
});
