/**
 * SAVE THE WORLD domain contract (ticket 02).
 *
 * Framework-light shared contract for tickets 03/04/05/07/10/11:
 * types + Zod schemas + freshness/eligibility/gap helpers + shared
 * filter/selected-crisis model + curated sample seed dataset.
 * Backend migration (ticket 13) replaces the data source behind
 * `DomainDataset` without changing this surface.
 */
export * from "./enums";
export * from "./schemas";
export * from "./freshness";
export * from "./reference-instant";
export * from "./eligibility";
export * from "./opportunity-gap";
export * from "./filters";
export * from "./search";
export * from "./validate-dataset";
export * from "./seed-data";
