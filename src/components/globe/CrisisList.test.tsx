import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sampleDataset } from "../../domain/index";
import CrisisList from "./CrisisList";

const locatedCrises = sampleDataset.crises.filter((crisis) => crisis.location);
const gaza = sampleDataset.crises.find(
  (crisis) => crisis.slug === "gaza-humanitarian-emergency"
)!;
const sudan = sampleDataset.crises.find(
  (crisis) => crisis.slug === "sudan-conflict"
)!;

function gazaItem() {
  return screen
    .getByRole("button", { name: /Gaza humanitarian emergency/i })
    .closest("li")!;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("CrisisList globe-selection reveal", () => {
  it("scrolls the matching row into view and focuses it", () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;

    render(
      <CrisisList
        crises={locatedCrises}
        selectedCrisisId={gaza.id}
        onSelect={vi.fn()}
        revealRequest={{ crisisId: gaza.id, nonce: 1 }}
      />
    );

    const item = gazaItem();
    expect(item).toHaveFocus();
    expect(item).toHaveAttribute("tabindex", "-1");
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.instances[0]).toBe(item);
  });

  it("leaves focus alone for list-originated selections", () => {
    render(
      <CrisisList
        crises={locatedCrises}
        selectedCrisisId={gaza.id}
        onSelect={vi.fn()}
        revealRequest={null}
      />
    );

    expect(gazaItem()).not.toHaveFocus();
  });

  it("re-reveals the same row when the same crisis is selected again", () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;

    const { rerender } = render(
      <CrisisList
        crises={locatedCrises}
        selectedCrisisId={gaza.id}
        onSelect={vi.fn()}
        revealRequest={{ crisisId: gaza.id, nonce: 1 }}
      />
    );
    expect(scrollIntoView).toHaveBeenCalledTimes(1);

    rerender(
      <CrisisList
        crises={locatedCrises}
        selectedCrisisId={sudan.id}
        onSelect={vi.fn()}
        revealRequest={{ crisisId: sudan.id, nonce: 2 }}
      />
    );

    const sudanItem = screen
      .getByRole("button", { name: /Sudan conflict/i })
      .closest("li")!;
    expect(sudanItem).toHaveFocus();
    expect(scrollIntoView).toHaveBeenCalledTimes(2);
    expect(scrollIntoView.mock.instances[1]).toBe(sudanItem);
  });
});
