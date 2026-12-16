import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { sampleDataset, type DomainDataset } from "../../domain";
import StoriesPage from "./StoriesPage";

function renderStories(dataset: DomainDataset = sampleDataset) {
  return render(
    <MemoryRouter initialEntries={["/stories"]}>
      <Routes>
        <Route
          path="/stories"
          element={
            <StoriesPage dataset={dataset} now="2026-06-15T12:00:00.000Z" />
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

const draftDataset: DomainDataset = {
  ...sampleDataset,
  stories: [
    ...sampleDataset.stories,
    {
      ...sampleDataset.stories[0],
      id: "story-draft-sample",
      slug: "draft-story-sample",
      title: "Unpublished draft headline should not appear",
      publicationStatus: "draft",
      publishedAt: null,
    },
    {
      ...sampleDataset.stories[0],
      id: "story-withdrawn-sample",
      slug: "withdrawn-story-sample",
      title: "Withdrawn story headline should not appear",
      publicationStatus: "withdrawn",
    },
  ],
};

describe("stories list page", () => {
  it("lists published seed stories with category, crisis and organization links, editorial source, dates and sample labelling", () => {
    renderStories();
    expect(
      screen.getByRole("heading", { level: 1, name: /stories/i })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/sample data/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/not live/i)).toBeInTheDocument();

    const ukraine = screen
      .getByRole("link", { name: /shelter support in ukraine/i })
      .closest("li");
    expect(ukraine).not.toBeNull();
    const card = within(ukraine as HTMLElement);
    expect(card.getAllByText(/category:\s*response/i).length).toBeGreaterThan(
      0
    );
    expect(card.getByRole("link", { name: /ukraine war/i })).toHaveAttribute(
      "href",
      "/crises/ukraine-war"
    );
    expect(card.getByRole("link", { name: /^UNHCR$/i })).toHaveAttribute(
      "href",
      "/organizations/unhcr"
    );
    // Editorial source + publication / review dates + freshness.
    expect(card.getByText(/UNHCR Data Portal/)).toBeInTheDocument();
    expect(card.getByText(/published 15 may 2026/i)).toBeInTheDocument();
    expect(card.getByText(/last reviewed 12 june 2026/i)).toBeInTheDocument();
    expect(card.getAllByText(/freshness:\s*current/i).length).toBeGreaterThan(
      0
    );

    const myanmar = screen
      .getByRole("link", { name: /myanmar earthquake recovery/i })
      .closest("li");
    expect(myanmar).not.toBeNull();
    const myanmarCard = within(myanmar as HTMLElement);
    expect(
      myanmarCard.getAllByText(/category:\s*recovery/i).length
    ).toBeGreaterThan(0);
    expect(
      myanmarCard.getByRole("link", { name: /myanmar earthquake 2025/i })
    ).toHaveAttribute("href", "/crises/myanmar-earthquake-2025");
    // Stale sample story is labelled stale, never presented as live.
    expect(
      myanmarCard.getAllByText(/freshness:\s*stale/i).length
    ).toBeGreaterThan(0);
    expect(myanmarCard.getAllByText(/stale/i).length).toBeGreaterThan(0);
  });

  it("excludes draft and withdrawn stories from the listing", () => {
    renderStories(draftDataset);
    expect(
      screen.queryByText(/unpublished draft headline should not appear/i)
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/withdrawn story headline should not appear/i)
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /unpublished draft/i })
    ).not.toBeInTheDocument();
  });

  it("shows an honest empty state when no published stories exist", () => {
    renderStories({ ...sampleDataset, stories: [] });
    expect(
      screen.getByRole("heading", { level: 1, name: /stories/i })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/no published stories/i).length).toBeGreaterThan(
      0
    );
    const impactLinks = screen.getAllByRole("link", {
      name: /humanity in action/i,
    });
    expect(impactLinks.length).toBeGreaterThan(0);
    expect(impactLinks[0]).toHaveAttribute("href", "/impact");
  });

  it("find filters published stories by multiple keywords across fields, and clearing restores the full list", async () => {
    const user = userEvent.setup();
    renderStories(draftDataset);
    const input = screen.getByRole("searchbox", {
      name: /find within listed stories/i,
    });
    await user.type(input, "ukraine shelter");
    expect(
      screen.getByRole("link", { name: /shelter support in ukraine/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /myanmar earthquake recovery/i })
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/1 of 2 published stories shown/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /clear find/i }));
    expect(input).toHaveValue("");
    expect(
      screen.getByRole("link", { name: /myanmar earthquake recovery/i })
    ).toBeInTheDocument();
    // Draft stories are never listed, even by a find that only matches them.
    expect(
      screen.queryByText(/unpublished draft headline should not appear/i)
    ).not.toBeInTheDocument();
  });

  it("find with no matches explains that no listed record matches — never absence of need — and clearing restores the list", async () => {
    const user = userEvent.setup();
    renderStories(draftDataset);
    const input = screen.getByRole("searchbox", {
      name: /find within listed stories/i,
    });
    // "unpublished" matches only the (unlisted) draft story.
    await user.type(input, "unpublished");
    expect(
      screen.getByRole("heading", {
        name: /no published stories match your find/i,
      })
    ).toBeInTheDocument();
    expect(screen.getByText(/no listed published stor/i)).toBeInTheDocument();
    expect(
      screen.getByText(/not evidence that there is no need/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /shelter support in ukraine/i })
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /clear find/i }));
    expect(
      screen.getByRole("link", { name: /shelter support in ukraine/i })
    ).toBeInTheDocument();
  });

  it("does not render crisis imagery or lives-saved style counters", () => {
    const { container } = renderStories();
    expect(container.querySelector("img")).toBeNull();
    expect(screen.queryByText(/lives saved/i)).not.toBeInTheDocument();
  });
});
