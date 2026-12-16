import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { sampleDataset } from "../../domain/index";

vi.mock("maplibre-gl", () => {
  class ThrowingMap {
    constructor() {
      throw new Error("Failed to initialize WebGL.");
    }
  }
  class MockMarker {
    element: HTMLElement;
    constructor(options: { element: HTMLElement }) {
      this.element = options.element;
    }
    setLngLat() {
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
    Map: ThrowingMap,
    Marker: MockMarker,
    NavigationControl: class {},
    ScaleControl: class {},
    AttributionControl: class {},
  };
});

import CrisisMap from "./CrisisMap";

describe("CrisisMap without WebGL", () => {
  it("renders an honest unavailable notice and does not throw", () => {
    render(
      <CrisisMap
        crises={sampleDataset.crises}
        selectedCrisisId={null}
        activeLayers={{ locations: true }}
        onSelectCrisis={vi.fn()}
      />
    );
    expect(screen.getByRole("alert")).toHaveTextContent(/map unavailable/i);
    expect(screen.getByRole("alert")).toHaveTextContent(/directory/i);
  });
});
