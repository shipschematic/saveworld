import { afterEach, describe, expect, it, vi } from "vitest";
import {
  computeFreshness,
  getAttributionFreshness,
  isStale,
} from "./freshness";

const now = "2026-12-16T00:00:00Z";

describe("computeFreshness", () => {
  it("current within 30 days of review", () => {
    expect(computeFreshness("2026-11-16T00:00:00Z", now)).toBe("current");
    expect(computeFreshness("2026-12-16T00:00:00Z", now)).toBe("current");
  });

  it("aging after 30 days, up to 90 days", () => {
    expect(computeFreshness("2026-11-15T00:00:00Z", now)).toBe("aging");
    expect(computeFreshness("2026-09-17T00:00:00Z", now)).toBe("aging");
  });

  it("stale after 90 days", () => {
    expect(computeFreshness("2026-09-16T00:00:00Z", now)).toBe("stale");
    expect(isStale("2026-09-16T00:00:00Z", now)).toBe(true);
    expect(isStale("2026-12-16T00:00:00Z", now)).toBe(false);
  });

  it("unknown when review date is missing or invalid, never stale-or-current", () => {
    expect(computeFreshness(null, now)).toBe("unknown");
    expect(computeFreshness(undefined, now)).toBe("unknown");
    expect(computeFreshness("not-a-date", now)).toBe("unknown");
    expect(isStale(null, now)).toBe(false);
  });

  it("future-dated review is current (clock skew), not an error", () => {
    expect(computeFreshness("2027-01-01T00:00:00Z", now)).toBe("current");
  });

  it("accepts Date objects for now", () => {
    expect(computeFreshness("2026-12-01T00:00:00Z", new Date(now))).toBe(
      "current"
    );
  });
});

describe("getAttributionFreshness", () => {
  it("classifies from the attribution reviewedAt date", () => {
    expect(
      getAttributionFreshness(
        {
          sourceIds: ["src-ocha"],
          publishedAt: "2026-10-01T00:00:00Z",
          retrievedAt: "2026-11-01T00:00:00Z",
          reviewedAt: "2026-11-20T00:00:00Z",
          confidence: "medium",
        },
        now
      )
    ).toBe("current");
    expect(
      getAttributionFreshness(
        {
          sourceIds: ["src-ocha"],
          publishedAt: "2025-01-01T00:00:00Z",
          retrievedAt: "2025-02-01T00:00:00Z",
          reviewedAt: "2025-03-01T00:00:00Z",
          confidence: "medium",
        },
        now
      )
    ).toBe("stale");
  });
});

describe("omitted reference instant uses the real clock (contract #22)", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("computeFreshness without now classifies against the current time", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-16T00:00:00.000Z"));
    expect(computeFreshness("2026-11-20T00:00:00Z")).toBe("current");
    expect(computeFreshness("2026-01-01T00:00:00Z")).toBe("stale");
  });

  it("isStale without now classifies against the current time", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-16T00:00:00.000Z"));
    expect(isStale("2026-01-01T00:00:00Z")).toBe(true);
    expect(isStale("2026-12-01T00:00:00Z")).toBe(false);
  });

  it("getAttributionFreshness without now classifies against the current time", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-16T00:00:00.000Z"));
    expect(
      getAttributionFreshness({
        sourceIds: ["src-ocha"],
        publishedAt: "2026-10-01T00:00:00Z",
        retrievedAt: "2026-11-01T00:00:00Z",
        reviewedAt: "2026-11-20T00:00:00Z",
        confidence: "medium",
      })
    ).toBe("current");
  });
});
