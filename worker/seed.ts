import type { DomainDataset } from "../src/domain";
import type { D1DatabaseLike } from "./d1";
import {
  crisisToRow,
  crisisUpdateToRow,
  appealToRow,
  evidenceToRow,
  impactToRow,
  needToRow,
  opportunityToRow,
  organizationToRow,
  relationshipToRow,
  type RowValues,
  sourceToRow,
  storyToRow,
  trustToRow,
} from "./mapping";

interface SeedTable {
  name: string;
  rows: RowValues[];
}

/**
 * Tables in foreign-key-safe order (parents before children), so the
 * generated SQL applies cleanly with foreign keys enforced.
 */
function seedTables(dataset: DomainDataset): SeedTable[] {
  return [
    {
      name: "dataset_meta",
      rows: [
        {
          id: 1,
          kind: dataset.kind,
          label: dataset.label,
          captured_at: dataset.capturedAt,
        },
      ],
    },
    { name: "crises", rows: dataset.crises.map(crisisToRow) },
    {
      name: "crisis_updates",
      rows: dataset.crisisUpdates.map(crisisUpdateToRow),
    },
    { name: "needs", rows: dataset.needs.map(needToRow) },
    {
      name: "organizations",
      rows: dataset.organizations.map(organizationToRow),
    },
    {
      name: "trust_assessments",
      rows: dataset.trustAssessments.map(trustToRow),
    },
    {
      name: "organization_crisis_relationships",
      rows: dataset.organizationCrisisRelationships.map(relationshipToRow),
    },
    {
      name: "donation_appeals",
      rows: dataset.donationAppeals.map(appealToRow),
    },
    {
      name: "opportunities",
      rows: dataset.opportunities.map(opportunityToRow),
    },
    { name: "sources", rows: dataset.sources.map(sourceToRow) },
    {
      name: "evidence_records",
      rows: dataset.evidenceRecords.map(evidenceToRow),
    },
    { name: "impact_records", rows: dataset.impactRecords.map(impactToRow) },
    { name: "stories", rows: dataset.stories.map(storyToRow) },
  ];
}

function sqlLiteral(value: string | number | null): string {
  if (value === null) return "NULL";
  if (typeof value === "number") return String(value);
  return `'${value.replaceAll("'", "''")}'`;
}

function upsertStatement(table: string, row: RowValues): string {
  const columns = Object.keys(row);
  const values = columns.map((column) => sqlLiteral(row[column] ?? null));
  const updates = columns
    .filter((column) => column !== "id")
    .map((column) => `${column} = excluded.${column}`)
    .join(", ");
  return `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${values.join(", ")}) ON CONFLICT(id) DO UPDATE SET ${updates};`;
}

/**
 * Idempotent seed SQL for a dataset: every statement upserts by id, so
 * re-running against local or remote D1 never duplicates rows.
 */
export function buildSeedSql(dataset: DomainDataset): string {
  const header = [
    "-- Generated from src/domain seed data by worker/seed.ts (buildSeedSql).",
    "-- Do not edit by hand; regenerate with:",
    "--   SAVEWORLD_GENERATE_SEED_SQL=1 pnpm exec vitest run worker/repo.test.ts -t generates",
    "-- Idempotent: every statement upserts by id (ON CONFLICT(id) DO UPDATE).",
    "",
  ].join("\n");
  const statements = seedTables(dataset).flatMap(({ name, rows }) =>
    rows.map((row) => upsertStatement(name, row))
  );
  return `${header}${statements.join("\n")}\n`;
}

/** Apply a dataset to D1 with bound parameters (same upserts as the SQL file). */
export async function applySeed(
  db: D1DatabaseLike,
  dataset: DomainDataset
): Promise<void> {
  for (const { name, rows } of seedTables(dataset)) {
    for (const row of rows) {
      const columns = Object.keys(row);
      const updates = columns
        .filter((column) => column !== "id")
        .map((column) => `${column} = excluded.${column}`)
        .join(", ");
      const placeholders = columns.map(() => "?").join(", ");
      await db
        .prepare(
          `INSERT INTO ${name} (${columns.join(", ")}) VALUES (${placeholders}) ON CONFLICT(id) DO UPDATE SET ${updates}`
        )
        .bind(...columns.map((column) => row[column] ?? null))
        .run();
    }
  }
}
