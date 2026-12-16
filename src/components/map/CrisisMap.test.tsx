import { act, render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { sampleDataset } from "../../domain/index";
import type { Crisis } from "../../domain/index";

vi.mock("maplibre-gl", () => {
  class MockMap {
    static instances: MockMap[] = [];
    options: Record<string, unknown>;
    handlers = new Map<string, (...args: never[]) => void>();
    sources = new Map<string, unknown>();
    layers: unknown[] = [];
    removed = false;
    constructor(options: Record<string, unknown>) {
      this.options = options;
      MockMap.instances.push(this);
    }
    on(event: string, handler: (...args: never[]) => void) {
      this.handlers.set(event, handler);
      return this;
    }
    addControl() {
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
    fitBounds() {
      return this;
    }
    flyTo() {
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
    constructor(options: { element: HTMLElement }) {
      this.element = options.element;
      MockMarker.instances.push(this);
    }
    setLngLat(lngLat: unknown) {
      this.lngLat = lngLat;
      return this;
    }
    addTo() {
      return this;
    }
    remove() {
      return this;
    }
  }
  return {
    Map: MockMap,
    Marker: MockMarker,
    NavigationControl: class {},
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
    Marker: { instances: Array<{ element: HTMLElement }> };
  }
).Marker;

function renderMap(
  overrides: Partial<{
    crises: Crisis[];
    selectedCrisisId: string | null;
    onSelectCrisis: (crisis: Crisis) => void;
    activeLayers: { locations: boolean; areas: boolean };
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
      activeLayers={overrides.activeLayers ?? { locations: true, areas: true }}
      onSelectCrisis={onSelectCrisis}
      now={overrides.now}
    />
  );
  return { ...utils, onSelectCrisis };
}

function markerFor(name: RegExp) {
  return MockMarkerClass.instances.find((m) =>
    name.test(m.element.getAttribute("aria-label") ?? "")
  );
}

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

  it("marks the selected crisis marker as pressed/current", () => {
    renderMap({ selectedCrisisId: "crisis-ukraine-war" });
    const labels = MockMarkerClass.instances.map((m) => ({
      label: m.element.getAttribute("aria-label"),
      pressed: m.element.getAttribute("aria-pressed"),
    }));
    const ukraine = labels.find((l) => /Ukraine/i.test(l.label ?? ""));
    expect(ukraine?.pressed).toBe("true");
  });

  it("adds the named approximate-areas layer on load when areas are active", () => {
    renderMap();
    const instance = MockMapClass.instances[0] as unknown as {
      trigger: (event: string) => void;
      layers: Array<{ id: string }>;
      sources: Map<string, unknown>;
    };
    instance.trigger("load");
    expect(instance.sources.has("crisis-areas")).toBe(true);
    expect(instance.layers.some((l) => l.id === "crisis-areas-layer")).toBe(
      true
    );
  });

  it("encodes Sudan marker as not stale at the injected capture-window instant", () => {
    renderMap({ now: "2026-06-15T12:00:00.000Z" });
    const sudan = markerFor(/Sudan/i);
    expect(sudan?.element.title).not.toMatch(/stale/i);
    expect(sudan?.element.style.cssText).toMatch(
      /background:\s*rgb\(15, 118, 110\)/i
    );
  });

  it("encodes Sudan marker as stale at the unified Dec 2026 instant", () => {
    renderMap({ now: "2026-12-16T00:00:00.000Z" });
    const sudan = markerFor(/Sudan/i);
    expect(sudan?.element.title).toMatch(/stale record/i);
    expect(sudan?.element.style.cssText).toMatch(
      /background:\s*rgb\(254, 243, 199\)/i
    );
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
