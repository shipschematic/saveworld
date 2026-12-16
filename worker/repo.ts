import type { DomainDataset } from "../src/domain";
import type { D1DatabaseLike } from "./d1";
import {
  crisisFromRow,
  crisisUpdateFromRow,
  type DbRow,
  appealFromRow,
  evidenceFromRow,
  impactFromRow,
  needFromRow,
  opportunityFromRow,
  organizationFromRow,
  relationshipFromRow,
  sourceFromRow,
  storyFromRow,
  trustFromRow,
} from "./mapping";

/**
 * D1-backed {@link DatasetRepository}. Phase-1 scale is small, so the
 * repository loads the full normalized dataset and the handler core
 * applies visibility, filtering, sorting, and pagination in memory;
 * this keeps one tested visibility implementation for every endpoint.
 */
export class D1DatasetRepository {
  constructor(private readonly db: D1DatabaseLike) {}

  async loadDataset(): Promise<DomainDataset> {
    const meta = await this.db
      .prepare("SELECT kind, label, captured_at FROM dataset_meta WHERE id = 1")
      .first<{ kind: string; label: string; captured_at: string }>();
    if (!meta) {
      throw new Error(
        "dataset_meta row missing; run migrations and the seed first"
      );
    }
    return {
      kind: meta.kind as DomainDataset["kind"],
      label: meta.label,
      capturedAt: meta.captured_at,
      crises: await this.all("crises", crisisFromRow),
      crisisUpdates: await this.all("crisis_updates", crisisUpdateFromRow),
      needs: await this.all("needs", needFromRow),
      organizations: await this.all("organizations", organizationFromRow),
      trustAssessments: await this.all("trust_assessments", trustFromRow),
      organizationCrisisRelationships: await this.all(
        "organization_crisis_relationships",
        relationshipFromRow
      ),
      donationAppeals: await this.all("donation_appeals", appealFromRow),
      opportunities: await this.all("opportunities", opportunityFromRow),
      sources: await this.all("sources", sourceFromRow),
      evidenceRecords: await this.all("evidence_records", evidenceFromRow),
      impactRecords: await this.all("impact_records", impactFromRow),
      stories: await this.all("stories", storyFromRow),
    };
  }

  private async all<T>(
    table: string,
    fromRow: (row: DbRow) => T
  ): Promise<T[]> {
    const { results } = await this.db
      .prepare(`SELECT * FROM ${table} ORDER BY id`)
      .all<DbRow>();
    return results.map(fromRow);
  }
}
