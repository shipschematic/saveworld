/**
 * Structural subset of the Cloudflare D1 API used by this worker.
 *
 * Deliberately not `@cloudflare/workers-types`: the handler core and
 * repository must typecheck and unit-test under plain Vitest/Node
 * without worker globals, and a pinned workers-types package adds
 * toolchain risk (the repo pins TypeScript 7). The real `D1Database`
 * binding satisfies this shape; worker/index.ts casts at the seam.
 */
export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  all<T>(): Promise<{ results: T[] }>;
  first<T>(): Promise<T | null>;
  run(): Promise<unknown>;
}

export interface D1DatabaseLike {
  prepare(sql: string): D1PreparedStatementLike;
}
