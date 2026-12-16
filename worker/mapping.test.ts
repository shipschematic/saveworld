import { describe, expect, it } from "vitest";
import { sampleDataset } from "../src/domain";
import {
  appealFromRow,
  appealToRow,
  crisisFromRow,
  crisisToRow,
  crisisUpdateFromRow,
  crisisUpdateToRow,
  evidenceFromRow,
  evidenceToRow,
  impactFromRow,
  impactToRow,
  needFromRow,
  needToRow,
  opportunityFromRow,
  opportunityToRow,
  organizationFromRow,
  organizationToRow,
  relationshipFromRow,
  relationshipToRow,
  sourceFromRow,
  sourceToRow,
  storyFromRow,
  storyToRow,
  trustFromRow,
  trustToRow,
} from "./mapping";

describe("row mapping round-trips seed entities without loss", () => {
  it("crises", () => {
    for (const crisis of sampleDataset.crises) {
      expect(crisisFromRow(crisisToRow(crisis))).toEqual(crisis);
    }
  });

  it("crisis updates", () => {
    for (const update of sampleDataset.crisisUpdates) {
      expect(crisisUpdateFromRow(crisisUpdateToRow(update))).toEqual(update);
    }
  });

  it("needs", () => {
    for (const need of sampleDataset.needs) {
      expect(needFromRow(needToRow(need))).toEqual(need);
    }
  });

  it("organizations", () => {
    for (const org of sampleDataset.organizations) {
      expect(organizationFromRow(organizationToRow(org))).toEqual(org);
    }
  });

  it("trust assessments", () => {
    for (const trust of sampleDataset.trustAssessments) {
      expect(trustFromRow(trustToRow(trust))).toEqual(trust);
    }
  });

  it("organization-crisis relationships", () => {
    for (const rel of sampleDataset.organizationCrisisRelationships) {
      expect(relationshipFromRow(relationshipToRow(rel))).toEqual(rel);
    }
  });

  it("donation appeals", () => {
    for (const appeal of sampleDataset.donationAppeals) {
      expect(appealFromRow(appealToRow(appeal))).toEqual(appeal);
    }
  });

  it("opportunities", () => {
    for (const opp of sampleDataset.opportunities) {
      expect(opportunityFromRow(opportunityToRow(opp))).toEqual(opp);
    }
  });

  it("sources", () => {
    for (const source of sampleDataset.sources) {
      expect(sourceFromRow(sourceToRow(source))).toEqual(source);
    }
  });

  it("evidence records", () => {
    for (const evidence of sampleDataset.evidenceRecords) {
      expect(evidenceFromRow(evidenceToRow(evidence))).toEqual(evidence);
    }
  });

  it("impact records", () => {
    for (const impact of sampleDataset.impactRecords) {
      expect(impactFromRow(impactToRow(impact))).toEqual(impact);
    }
  });

  it("stories", () => {
    for (const story of sampleDataset.stories) {
      expect(storyFromRow(storyToRow(story))).toEqual(story);
    }
  });

  it("null location and null funding survive the round-trip", () => {
    const crisis = sampleDataset.crises[0];
    if (!crisis) throw new Error("fixture missing");
    const noLocation = { ...crisis, location: null };
    expect(crisisFromRow(crisisToRow(noLocation))).toEqual(noLocation);

    const appeal = sampleDataset.donationAppeals[0];
    if (!appeal) throw new Error("fixture missing");
    const nullFunding = {
      ...appeal,
      funding: {
        requested: null,
        pledged: null,
        received: null,
        assistanceDelivered: null,
      },
    };
    expect(appealFromRow(appealToRow(nullFunding))).toEqual(nullFunding);
  });

  it("latitude and longitude are separate numeric columns for bounding-box queries", () => {
    const crisis = sampleDataset.crises[0];
    if (!crisis?.location) throw new Error("fixture missing");
    const row = crisisToRow(crisis);
    expect(row.latitude).toBe(crisis.location.latitude);
    expect(row.longitude).toBe(crisis.location.longitude);
    expect(typeof row.latitude).toBe("number");
  });
});
