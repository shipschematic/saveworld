import { act, render, screen, fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sampleDataset } from "../../domain/index";
import type { Crisis } from "../../domain/index";

vi.mock("maplibre-gl", () => {
  class MockMap {
    static instances: MockMap[] = [];
    options: Record<string, unknown>;
    handlers = new Map<string, (...args: never[]) => void>();
    sources = new Map<string, unknown>();
    layers: unknown[] = [];
    controls: string[] = [];
    controlOptions: unknown[] = [];
    flyToCalls: unknown[] = [];
    jumpToCalls: unknown[] = [];
    fitBoundsCalls: unknown[][] = [];
    resizeCalls = 0;
    removed = false;
    constructor(options: Record<string, unknown>) {
      this.options = options;
      MockMap.instances.push(this);
    }
    on(event: string, handler: (...args: never[]) => void) {
      this.handlers.set(event, handler);
      return this;
    }
    addControl(control: object, options?: unknown) {
      this.controls.push(control.constructor.name);
      this.controlOptions.push(options);
      return this;
    }
    resize() {
      this.resizeCalls += 1;
      return this;
    }
    addSource(name: string, source: unknown) {
      this.sources.set(name, source);
      return this;
    }
    getSource() {
      return { setData: vi.fn() };
    }
    addLayer(layer: unknown) {
      this.layers.push(layer);
      return this;
    }
    setLayoutProperty() {
      return this;
    }
    fitBounds(...args: unknown[]) {
      this.fitBoundsCalls.push(args);
      return this;
    }
    flyTo(options: unknown) {
      this.flyToCalls.push(options);
      return this;
    }
    jumpTo(options: unknown) {
      this.jumpToCalls.push(options);
      return this;
    }
    getBounds() {
      return {
        getWest: () => -180,
        getSouth: () => -90,
        getEast: () => 180,
        getNorth: () => 90,
      };
    }
    remove() {
      this.removed = true;
    }
    trigger(event: string, ...args: never[]) {
      this.handlers.get(event)?.(...args);
    }
  }
  class MockMarker {
    static instances: MockMarker[] = [];
    element: HTMLElement;
    lngLat: unknown;
    lngLatCalls = 0;
    removed = false;
    constructor(options: { element: HTMLElement }) {
      this.element = options.element;
      MockMarker.instances.push(this);
    }
    setLngLat(lngLat: unknown) {
      this.lngLat = lngLat;
      this.lngLatCalls += 1;
      return this;
    }
    addTo() {
      return this;
    }
    remove() {
      this.removed = true;
      return this;
    }
  }
  return {
    Map: MockMap,
    Marker: MockMarker,
    NavigationControl: class NavigationControl {},
    ScaleControl: class ScaleControl {},
    AttributionControl: class {},
  };
});

import * as maplibregl from "maplibre-gl";
import CrisisMap from "./CrisisMap";

const MockMapClass = (
  maplibregl as unknown as { Map: { instances: unknown[] } }
).Map;
const MockMarkerClass = (
  maplibregl as unknown as {
    Marker: {
      instances: Array<{
        element: HTMLElement;
        lngLatCalls: number;
        removed: boolean;
      }>;
    };
  }
).Marker;

function renderMap(
  overrides: Partial<{
    crises: Crisis[];
    selectedCrisisId: string | null;
    onSelectCrisis: (crisis: Crisis) => void;
    activeLayers: { locations: boolean };
    now: string;
  }> = {}
) {
  MockMapClass.instances.length = 0;
  MockMarkerClass.instances.length = 0;
  const onSelectCrisis = overrides.onSelectCrisis ?? vi.fn();
  const utils = render(
    <CrisisMap
      crises={overrides.crises ?? sampleDataset.crises}
      selectedCrisisId={overrides.selectedCrisisId ?? null}
      activeLayers={overrides.activeLayers ?? { locations: true }}
      onSelectCrisis={onSelectCrisis}
      now={overrides.now}
    />
  );
  return { ...utils, onSelectCrisis };
}

function markerFor(name: RegExp) {
  return MockMarkerClass.instances.find(
    (m) => !m.removed && name.test(m.element.getAttribute("aria-label") ?? "")
  );
}

/** Visual (severity-sized) span inside the >=44px hit-area button. */
function visualFor(name: RegExp) {
  const marker = markerFor(name);
  return marker?.element.querySelector<HTMLElement>("[data-map-marker-visual]");
}

function stubReducedMotion(matches: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: query.includes("prefers-reduced-motion") ? matches : false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(() => false),
    }))
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.style.overflow = "";
});

describe("CrisisMap (MapLibre stubbed)", () => {
  it("creates one marker per located seed crisis with an accessible name", () => {
    renderMap();
    const labels = MockMarkerClass.instances.map((m) =>
      m.element.getAttribute("aria-label")
    );
    expect(labels).toHaveLength(4);
    expect(labels.join(" ")).toMatch(/Sudan/i);
    expect(labels.join(" ")).toMatch(/Myanmar/i);
  });

  it("activating a marker selects that crisis", () => {
    const { onSelectCrisis } = renderMap();
    const markers = MockMarkerClass.instances;
    fireEvent.click(markers[0].element);
    expect(onSelectCrisis).toHaveBeenCalledTimes(1);
    const calls = (onSelectCrisis as unknown as { mock: { calls: Crisis[][] } })
      .mock.calls;
    expect(calls[0][0].slug).toBe("sudan-conflict");
  });

  it("marks the selected crisis marker as pressed and states selected in its name", () => {
    renderMap({ selectedCrisisId: "crisis-ukraine-war" });
    const labels = MockMarkerClass.instances.map((m) => ({
      label: m.element.getAttribute("aria-label"),
      pressed: m.element.getAttribute("aria-pressed"),
    }));
    const ukraine = labels.find((l) => /Ukraine/i.test(l.label ?? ""));
    expect(ukraine?.pressed).toBe("true");
    expect(ukraine?.label).toMatch(/selected/i);
  });

  it("adds no fixed-pixel approximate-areas layer on load", () => {
    renderMap();
    const instance = MockMapClass.instances[0] as unknown as {
      trigger: (event: string) => void;
      layers: Array<{ id: string }>;
      sources: Map<string, unknown>;
    };
    act(() => instance.trigger("load"));
    expect(instance.sources.has("crisis-areas")).toBe(false);
    expect(instance.layers).toHaveLength(0);
  });

  it("names Sudan marker with globe category, status, severity and freshness at the capture-window instant", () => {
    renderMap({ now: "2026-06-15T12:00:00.000Z" });
    const sudan = markerFor(/Sudan/i);
    const label = sudan?.element.getAttribute("aria-label") ?? "";
    expect(label).toContain("conflict (diamond marker)");
    expect(label).toContain("deteriorating (ring cue)");
    expect(label).toContain("severity critical");
    expect(label).toContain("freshness current");
    expect(label).not.toMatch(/stale/i);
    expect(sudan?.element.title).not.toMatch(/stale/i);
    expect(visualFor(/Sudan/i)?.style.cssText).toMatch(
      /background:\s*rgb\(248, 113, 113\)/i
    );
  });

  it("states stale record in Sudan marker name and hatches its fill at the unified Dec 2026 instant", () => {
    renderMap({ now: "2026-12-16T00:00:00.000Z" });
    const sudan = markerFor(/Sudan/i);
    const label = sudan?.element.getAttribute("aria-label") ?? "";
    expect(label).toMatch(/stale record/i);
    expect(sudan?.element.title).toMatch(/stale record/i);
    expect(visualFor(/Sudan/i)?.style.cssText).toMatch(/rgb\(254, 243, 199\)/i);
    expect(visualFor(/Sudan/i)?.style.cssText).toMatch(
      /repeating-linear-gradient/i
    );
  });

  it("encodes category glyph and severity size on markers", () => {
    renderMap({ now: "2026-06-15T12:00:00.000Z" });
    const sudan = markerFor(/Sudan/i);
    const myanmar = markerFor(/Myanmar/i);
    const ukraine = markerFor(/Ukraine/i);
    expect(sudan?.element.textContent).toBe("◆");
    expect(myanmar?.element.textContent).toBe("▲");
    // Severity size stays visual; the button itself is the >=44px hit area.
    expect(visualFor(/Sudan/i)?.style.width).toBe("48px");
    expect(visualFor(/Ukraine/i)?.style.width).toBe("40px");
    expect(visualFor(/Myanmar/i)?.style.width).toBe("32px");
    for (const marker of [sudan, ukraine, myanmar]) {
      expect(marker?.element.style.minWidth).toBe("44px");
      expect(marker?.element.style.minHeight).toBe("44px");
    }
    expect(myanmar?.element.getAttribute("aria-label")).toContain(
      "natural-disaster (triangle cone marker)"
    );
    expect(myanmar?.element.getAttribute("aria-label")).toContain(
      "recovery (flat base ring cue)"
    );
    expect(myanmar?.element.getAttribute("aria-label")).toContain(
      "severity moderate"
    );
  });

  it("encodes status cue outside the marker fill", () => {
    renderMap({ now: "2026-06-15T12:00:00.000Z" });
    const sudan = markerFor(/Sudan/i);
    // Status ring lives on the visual span, outside its fill.
    expect(visualFor(/Sudan/i)?.style.boxShadow).toMatch(/0px 0px 0px 3px/i);
    expect(visualFor(/Myanmar/i)?.style.outlineStyle).toBe("dotted");
    expect(visualFor(/Ukraine/i)?.style.outlineStyle).toBe("none");
    // Focus ring must not fight the status outline: the button carries a
    // :focus-visible style rule instead of an inline outline.
    expect(sudan?.element.style.outlineStyle).not.toBe("dotted");
    const styleText = document.querySelector("style")?.textContent ?? "";
    expect(styleText).toMatch(/:focus-visible/);
    expect(styleText).toMatch(/crisis-map-marker/);
  });

  it("renders a legend explaining every marker encoding", () => {
    renderMap();
    expect(screen.getByText(/map legend/i)).toBeVisible();
    expect(screen.getByText(/conflict \(diamond\)/i)).toBeVisible();
    expect(
      screen.getByText(/natural-disaster \(triangle cone\)/i)
    ).toBeVisible();
    expect(screen.getByText(/marker size grows with severity/i)).toBeVisible();
    expect(screen.getByText(/solid outer ring.*deteriorating/i)).toBeVisible();
    expect(screen.getByText(/dashed outline.*emerging/i)).toBeVisible();
    expect(screen.getByText(/dotted outline.*recovery/i)).toBeVisible();
    expect(screen.getByText(/no extra outline.*ongoing/i)).toBeVisible();
    expect(screen.getByText(/stale record/i).textContent).toMatch(/hatched/i);
    expect(screen.getByText(/selected/i).textContent).toMatch(/dark border/i);
  });

  it("adds a scale control alongside navigation", () => {
    renderMap();
    const instance = MockMapClass.instances[0] as unknown as {
      controls: string[];
    };
    expect(instance.controls).toContain("NavigationControl");
    expect(instance.controls).toContain("ScaleControl");
  });

  it("shows a loading state until the map load event, then clears it", () => {
    renderMap();
    expect(screen.getByRole("status")).toHaveTextContent(
      /loading operational map/i
    );
    const instance = MockMapClass.instances[0] as unknown as {
      trigger: (event: string) => void;
    };
    act(() => instance.trigger("load"));
    expect(screen.queryByText(/loading operational map/i)).toBeNull();
  });

  it("updates markers in place when bounds change and selection changes, removing filtered-out markers", () => {
    const { onSelectCrisis, rerender } = renderMap({
      now: "2026-06-15T12:00:00.000Z",
    });
    const sudan = markerFor(/Sudan/i);
    const created = MockMarkerClass.instances.length;
    const instance = MockMapClass.instances[0] as unknown as {
      trigger: (event: string) => void;
    };
    act(() => instance.trigger("moveend"));
    expect(MockMarkerClass.instances).toHaveLength(created);
    expect(markerFor(/Sudan/i)?.element).toBe(sudan?.element);
    expect(sudan?.removed).toBe(false);

    rerender(
      <CrisisMap
        crises={sampleDataset.crises}
        selectedCrisisId="crisis-sudan-conflict"
        activeLayers={{ locations: true }}
        onSelectCrisis={onSelectCrisis}
        now="2026-06-15T12:00:00.000Z"
      />
    );
    expect(MockMarkerClass.instances).toHaveLength(created);
    expect(markerFor(/Sudan/i)?.element).toBe(sudan?.element);
    expect(sudan?.element).toHaveAttribute(
      "aria-label",
      expect.stringMatching(/selected/i)
    );
    expect(sudan?.element.getAttribute("aria-pressed")).toBe("true");

    rerender(
      <CrisisMap
        crises={sampleDataset.crises.filter((c) => c.slug === "ukraine-war")}
        selectedCrisisId={null}
        activeLayers={{ locations: true }}
        onSelectCrisis={onSelectCrisis}
        now="2026-06-15T12:00:00.000Z"
      />
    );
    expect(MockMarkerClass.instances).toHaveLength(created);
    expect(sudan?.removed).toBe(true);
    expect(markerFor(/Sudan/i)).toBeUndefined();
  });

  it("selection change keeps marker instances and never repositions them", () => {
    const { rerender, onSelectCrisis } = renderMap({
      now: "2026-06-15T12:00:00.000Z",
    });
    const before = MockMarkerClass.instances.map((marker) => ({
      element: marker.element,
      lngLatCalls: marker.lngLatCalls,
    }));
    expect(before.length).toBeGreaterThan(0);
    for (const marker of before) expect(marker.lngLatCalls).toBe(1);

    rerender(
      <CrisisMap
        crises={sampleDataset.crises}
        selectedCrisisId="crisis-sudan-conflict"
        activeLayers={{ locations: true }}
        onSelectCrisis={onSelectCrisis}
        now="2026-06-15T12:00:00.000Z"
      />
    );

    expect(MockMarkerClass.instances).toHaveLength(before.length);
    MockMarkerClass.instances.forEach((marker, index) => {
      expect(marker.element).toBe(before[index].element);
      // Selection only re-encodes; coordinates must not be written again.
      expect(marker.lngLatCalls).toBe(before[index].lngLatCalls);
    });
    const pressed = MockMarkerClass.instances.filter(
      (marker) => marker.element.getAttribute("aria-pressed") === "true"
    );
    expect(pressed).toHaveLength(1);
    expect(pressed[0].element.getAttribute("aria-label")).toMatch(/selected/i);
  });

  it("expands the map to a full-screen pattern and shrinks it back, resizing the map", () => {
    renderMap();
    const container = screen.getByRole("group", {
      name: /operational map of crises/i,
    });
    expect(container.className).toMatch(/h-\[420px\]/);
    const expand = screen.getByRole("button", { name: /expand map/i });
    expect(expand).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(expand);
    expect(screen.getByRole("button", { name: /shrink map/i })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    expect(container.className).toMatch(/h-full/);
    const instance = MockMapClass.instances[0] as unknown as {
      resizeCalls: number;
    };
    expect(instance.resizeCalls).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: /shrink map/i }));
    expect(screen.getByRole("button", { name: /expand map/i })).toHaveAttribute(
      "aria-expanded",
      "false"
    );
    expect(container.className).toMatch(/h-\[420px\]/);
  });

  it("enlarges vendor navigation-control buttons to 44px touch targets", () => {
    renderMap();
    const styleText = document.querySelector("style")?.textContent ?? "";
    expect(styleText).toMatch(/maplibregl-ctrl button/);
    expect(styleText).toMatch(/min-width:\s*44px/);
    expect(styleText).toMatch(/min-height:\s*44px/);
  });

  it("moves instantly (jumpTo, duration-0 fitBounds) under reduced motion and flies otherwise", () => {
    stubReducedMotion(true);
    const { rerender, onSelectCrisis } = renderMap();
    const instance = MockMapClass.instances[0] as unknown as {
      flyToCalls: unknown[];
      jumpToCalls: unknown[];
      fitBoundsCalls: unknown[][];
      trigger: (event: string) => void;
    };
    act(() => instance.trigger("load"));
    expect(instance.fitBoundsCalls.length).toBeGreaterThan(0);
    for (const args of instance.fitBoundsCalls) {
      expect(args[1]).toMatchObject({ duration: 0 });
    }
    rerender(
      <CrisisMap
        crises={sampleDataset.crises}
        selectedCrisisId="crisis-sudan-conflict"
        activeLayers={{ locations: true }}
        onSelectCrisis={onSelectCrisis}
        now="2026-06-15T12:00:00.000Z"
      />
    );
    expect(instance.jumpToCalls.length).toBeGreaterThan(0);
    expect(instance.flyToCalls).toHaveLength(0);
  });

  it("expand mode: Escape closes, focus moves in and returns, body scroll locks", async () => {
    const userModule = await import("@testing-library/user-event");
    const user = userModule.default.setup();
    renderMap();
    const container = screen.getByRole("group", {
      name: /operational map of crises/i,
    });
    const expand = screen.getByRole("button", { name: /expand map/i });
    expand.focus();
    await user.click(expand);
    const shrink = screen.getByRole("button", { name: /shrink map/i });
    expect(document.body.style.overflow).toBe("hidden");
    expect(shrink).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: /expand map/i })).toHaveAttribute(
      "aria-expanded",
      "false"
    );
    expect(document.body.style.overflow).toBe("");
    expect(screen.getByRole("button", { name: /expand map/i })).toHaveFocus();
    expect(container.className).toMatch(/h-\[420px\]/);
  });

  it("shows an unavailable notice instead of a blank area when the map fails to load", () => {
    renderMap();
    const instance = MockMapClass.instances[0] as unknown as {
      trigger: (event: string, arg: unknown) => void;
    };
    act(() => {
      instance.trigger("error", { error: new Error("style failed to load") });
    });
    expect(screen.getByRole("alert")).toHaveTextContent(/map unavailable/i);
  });
});
