import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import {
  domainDatasetSchema,
  sampleDataset,
  type DomainDataset,
} from "../src/domain";
import type { D1DatabaseLike, D1PreparedStatementLike } from "./d1";
import { D1DatasetRepository } from "./repo";
import { applySeed, buildSeedSql } from "./seed";

const migrationSql = readFileSync(
  join(process.cwd(), "migrations/0001_init.sql"),
  "utf8"
);
const seedSqlPath = join(process.cwd(), "worker/seed.sql");
const TABLE_NAMES = [
  "dataset_meta",
  "crises",
  "crisis_updates",
  "needs",
  "organizations",
  "trust_assessments",
  "organization_crisis_relationships",
  "donation_appeals",
  "opportunities",
  "sources",
  "evidence_records",
  "impact_records",
  "stories",
] as const;

/** Minimal D1-shaped adapter over a real in-memory SQLite database. */
class SqliteD1 implements D1DatabaseLike {
  constructor(private readonly db: DatabaseSync) {}

  prepare(sql: string): D1PreparedStatementLike {
    const stmt = this.db.prepare(sql);
    let params: unknown[] = [];
    const prepared: D1PreparedStatementLike = {
      bind: (...values: unknown[]) => {
        params = values;
        return prepared;
      },
      all: async <T>() => ({
        results: stmt.all(...(params as never[])) as T[],
      }),
      first: async <T>() =>
        (stmt.get(...(params as never[])) as T | undefined) ?? null,
      run: async () => {
        stmt.run(...(params as never[]));
        return {};
      },
    };
    return prepared;
  }
}

function seededDb(): { raw: DatabaseSync; d1: SqliteD1 } {
  const raw = new DatabaseSync(":memory:");
  raw.exec("PRAGMA foreign_keys = ON");
  raw.exec(migrationSql);
  const seedSql = readFileSync(seedSqlPath, "utf8");
  raw.exec(seedSql);
  raw.exec(seedSql);
  return { raw, d1: new SqliteD1(raw) };
}

function rowCount(raw: DatabaseSync, table: string): number {
  const row = raw.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as {
    n: number;
  };
  return row.n;
}

function sortedDataset(dataset: DomainDataset): DomainDataset {
  const byId = <T extends { id: string }>(items: readonly T[]): T[] =>
    [...items].sort((a, b) => a.id.localeCompare(b.id));
  return {
    ...dataset,
    crises: byId(dataset.crises),
    crisisUpdates: byId(dataset.crisisUpdates),
    needs: byId(dataset.needs),
    organizations: byId(dataset.organizations),
    trustAssessments: byId(dataset.trustAssessments),
    organizationCrisisRelationships: byId(
      dataset.organizationCrisisRelationships
    ),
    donationAppeals: byId(dataset.donationAppeals),
    opportunities: byId(dataset.opportunities),
    sources: byId(dataset.sources),
    evidenceRecords: byId(dataset.evidenceRecords),
    impactRecords: byId(dataset.impactRecords),
    stories: byId(dataset.stories),
  };
}

describe("D1 seed and repository", () => {
  it("applies migrations and seed twice without duplicating rows", () => {
    const { raw } = seededDb();
    expect(rowCount(raw, "dataset_meta")).toBe(1);
    expect(rowCount(raw, "crises")).toBe(sampleDataset.crises.length);
    expect(rowCount(raw, "needs")).toBe(sampleDataset.needs.length);
    expect(rowCount(raw, "organizations")).toBe(
      sampleDataset.organizations.length
    );
    expect(rowCount(raw, "trust_assessments")).toBe(
      sampleDataset.trustAssessments.length
    );
    expect(rowCount(raw, "donation_appeals")).toBe(
      sampleDataset.donationAppeals.length
    );
    expect(rowCount(raw, "opportunities")).toBe(
      sampleDataset.opportunities.length
    );
    expect(rowCount(raw, "sources")).toBe(sampleDataset.sources.length);
    expect(rowCount(raw, "evidence_records")).toBe(
      sampleDataset.evidenceRecords.length
    );
    expect(rowCount(raw, "impact_records")).toBe(
      sampleDataset.impactRecords.length
    );
    expect(rowCount(raw, "stories")).toBe(sampleDataset.stories.length);
    expect(rowCount(raw, "crisis_updates")).toBe(
      sampleDataset.crisisUpdates.length
    );
    expect(rowCount(raw, "organization_crisis_relationships")).toBe(
      sampleDataset.organizationCrisisRelationships.length
    );
  });

  it("applySeed upserts by id when applied twice with bound parameters", async () => {
    const raw = new DatabaseSync(":memory:");
    raw.exec("PRAGMA foreign_keys = ON");
    raw.exec(migrationSql);
    const d1 = new SqliteD1(raw);
    await applySeed(d1, sampleDataset);
    await applySeed(d1, sampleDataset);
    expect(rowCount(raw, "crises")).toBe(sampleDataset.crises.length);
    expect(rowCount(raw, "stories")).toBe(sampleDataset.stories.length);
    const dataset = await new D1DatasetRepository(d1).loadDataset();
    expect(sortedDataset(dataset)).toEqual(sortedDataset(sampleDataset));
  });

  it("repository round-trips the seeded dataset with no loss", async () => {
    const { d1 } = seededDb();
    const dataset = await new D1DatasetRepository(d1).loadDataset();
    expect(domainDatasetSchema.parse(dataset)).toBeTruthy();
    expect(sortedDataset(dataset)).toEqual(sortedDataset(sampleDataset));
  });

  it("committed seed.sql matches buildSeedSql(sampleDataset) and every insert upserts", () => {
    const seedSql = readFileSync(seedSqlPath, "utf8");
    expect(seedSql).toBe(buildSeedSql(sampleDataset));
    const inserts = seedSql.match(/INSERT INTO /g) ?? [];
    const upserts = seedSql.match(/ON CONFLICT\(id\) DO UPDATE SET/g) ?? [];
    expect(inserts.length).toBeGreaterThan(0);
    expect(upserts.length).toBe(inserts.length);
    for (const table of TABLE_NAMES) {
      expect(seedSql, table).toContain(`INSERT INTO ${table} `);
    }
  });

  it.skipIf(process.env.SAVEWORLD_GENERATE_SEED_SQL !== "1")(
    "generates worker/seed.sql from sampleDataset",
    () => {
      writeFileSync(seedSqlPath, buildSeedSql(sampleDataset));
    }
  );
});
