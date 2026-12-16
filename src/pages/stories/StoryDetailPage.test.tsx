import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { sampleDataset, type DomainDataset } from "../../domain";
import StoryDetailPage from "./StoryDetailPage";

function renderStory(slug: string, dataset: DomainDataset = sampleDataset) {
  return render(
    <MemoryRouter initialEntries={[`/stories/${slug}`]}>
      <Routes>
        <Route
          path="/stories/:slug"
          element={
            <StoryDetailPage dataset={dataset} now="2026-06-15T12:00:00.000Z" />
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

const gatedDataset: DomainDataset = {
  ...sampleDataset,
  stories: [
    {
      ...sampleDataset.stories[0],
      id: "story-media-sample",
      slug: "media-gate-sample",
      title: "Media gate sample story",
      body: "Body of the media gate sample story.",
      mediaReferences: [
        {
          url: "https://example.org/cleared-media.jpg",
          credit: "Cleared Credit",
          rightsConfirmed: true,
          consentConfirmed: true,
        },
        {
          url: "https://example.org/withheld-media.jpg",
          credit: "Withheld Credit",
          rightsConfirmed: false,
          consentConfirmed: true,
        },
      ],
    },
    {
      ...sampleDataset.stories[0],
      id: "story-draft-detail",
      slug: "draft-detail-sample",
      title: "Draft detail headline secret",
      body: "DRAFTBODYSECRET should never render.",
      publicationStatus: "draft",
      publishedAt: null,
    },
  ],
};

describe("story detail page", () => {
  it("renders a published seed story at its stable slug with body, links, dates and editorial source", () => {
    renderStory("ukraine-shelter-support-sample");
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /shelter support in ukraine/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/sample editorial summary of agency-reported/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/asserts no individual outcomes/i)
    ).toBeInTheDocument();
    expect(screen.getAllByText(/category:\s*response/i).length).toBeGreaterThan(
      0
    );
    expect(
      screen.getAllByText(/published 15 may 2026/i).length
    ).toBeGreaterThan(0);
    expect(screen.getByText(/UNHCR Data Portal/)).toBeInTheDocument();
    expect(
      screen.getAllByText(/last reviewed 12 june 2026/i).length
    ).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: /ukraine war/i })).toHaveAttribute(
      "href",
      "/crises/ukraine-war"
    );
    expect(screen.getByRole("link", { name: /^UNHCR$/i })).toHaveAttribute(
      "href",
      "/organizations/unhcr"
    );
    expect(screen.getByRole("link", { name: /all stories/i })).toHaveAttribute(
      "href",
      "/stories"
    );
    // Seed story carries no media: typographic treatment only.
    expect(
      screen.getByText(/no media is published with this story/i)
    ).toBeInTheDocument();
    expect(document.querySelector("img")).toBeNull();
    expect(screen.getAllByText(/sample data/i).length).toBeGreaterThan(0);
  });

  it("unknown slug shows not-found state with recovery links", () => {
    renderStory("no-such-story");
    expect(
      screen.getByRole("heading", { level: 1, name: /story not found/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/no-such-story/)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /browse stories/i })
    ).toHaveAttribute("href", "/stories");
  });

  it("draft story slug is gated: neither title nor body renders", () => {
    renderStory("draft-detail-sample", gatedDataset);
    expect(
      screen.getByRole("heading", { level: 1, name: /story not found/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/draft detail headline secret/i)
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/DRAFTBODYSECRET/)).not.toBeInTheDocument();
  });

  it("media gate: rights- and consent-confirmed media shows with credit; unconfirmed media is withheld entirely", () => {
    const { container } = renderStory("media-gate-sample", gatedDataset);
    const img = document.querySelector("img");
    expect(img).not.toBeNull();
    expect(img).toHaveAttribute("src", "https://example.org/cleared-media.jpg");
    expect(screen.getByText(/Cleared Credit/)).toBeInTheDocument();
    expect(screen.getAllByText(/rights confirmed/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/consent confirmed/i).length).toBeGreaterThan(0);
    // Withheld item: no image, no link, URL nowhere in rendered output.
    expect(container.innerHTML).not.toContain("withheld-media.jpg");
    expect(screen.getByText(/Withheld Credit/)).toBeInTheDocument();
    expect(
      screen.getAllByText(/not both confirmed|withheld/i).length
    ).toBeGreaterThan(0);
  });

  it("labels a stale story as stale", () => {
    renderStory("myanmar-earthquake-recovery-sample");
    expect(screen.getAllByText(/freshness:\s*stale/i).length).toBeGreaterThan(
      0
    );
    expect(screen.getAllByText(/stale/i).length).toBeGreaterThan(0);
  });
});
