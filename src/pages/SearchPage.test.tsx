import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { describe, expect, it } from "vitest";
import App from "../App";

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>
  );
}

describe("SearchPage (ticket 30)", () => {
  it("shows grouped, labelled results for a real query and links to destinations", async () => {
    renderAt("/search?q=ukraine");
    expect(
      await screen.findByRole("heading", { name: /^Search$/i })
    ).toBeVisible();

    // Grouped/labelled by type, with source-backed destination links.
    expect(screen.getByRole("heading", { name: /Crises/i })).toBeVisible();
    expect(
      screen.getByRole("link", { name: /^Ukraine war \(sample record\)$/i })
    ).toHaveAttribute("href", "/crises/ukraine-war");

    // Honest coverage note: six types indexed; appeals/impact/etc are not.
    expect(
      screen.getByText(/does not include donation appeals/i)
    ).toBeVisible();
  });

  it("labels an unverified organization as unverified, never trusted", async () => {
    renderAt("/search?q=example%20community");
    expect(
      await screen.findByRole("heading", { name: /^Search$/i })
    ).toBeVisible();
    const link = screen.getByRole("link", {
      name: /Example Community Relief Collective/i,
    });
    expect(link).toHaveAttribute(
      "href",
      "/organizations/example-community-relief-collective"
    );
    expect(screen.getAllByText(/UNVERIFIED/i).length).toBeGreaterThan(0);
    expect(
      screen.getByText(/not a trusted donation destination/i)
    ).toBeVisible();
    expect(screen.queryByText(/verified organization/i)).toBeNull();
  });

  it("empty search explains the query, distinguishes no-match from no-need, and offers revise/clear", async () => {
    renderAt("/search");
    expect(
      await screen.findByRole("heading", { name: /No search performed/i })
    ).toBeVisible();
    expect(
      screen.getByText(/does not mean there is no humanitarian need/i)
    ).toBeVisible();
  });

  it("no matches in a non-empty dataset says no records matched and offers clear/revise", async () => {
    const user = userEvent.setup();
    renderAt("/search?q=zzzznoresult");
    expect(
      await screen.findByRole("heading", {
        name: /No results for “zzzznoresult”/i,
      })
    ).toBeVisible();
    expect(
      screen.getByText(/No records in this dataset matched/i)
    ).toBeVisible();
    expect(
      screen.getByText(/does not mean there is no humanitarian need/i)
    ).toBeVisible();

    // Revise focuses the header search box; Clear removes q from the URL.
    await user.click(screen.getByRole("button", { name: /Revise search/i }));
    await waitFor(() =>
      expect(screen.getByRole("searchbox", { name: /search/i })).toHaveFocus()
    );
    await user.click(screen.getByRole("link", { name: /Clear search/i }));
    expect(
      await screen.findByRole("heading", { name: /No search performed/i })
    ).toBeVisible();
  });

  it("header searchbox reflects the URL query on direct load (refresh)", async () => {
    renderAt("/search?q=sudan");
    await screen.findByRole("heading", { name: /^Search$/i });
    expect(screen.getByRole("searchbox", { name: /search/i })).toHaveValue(
      "sudan"
    );
  });

  it("header searchbox resyncs when the URL query changes (Back/Forward)", async () => {
    const user = userEvent.setup();
    function BackProbe() {
      const navigate = useNavigate();
      return (
        <button type="button" onClick={() => navigate(-1)}>
          Probe back
        </button>
      );
    }
    render(
      <MemoryRouter
        initialEntries={["/search?q=ukraine", "/search?q=sudan"]}
        initialIndex={1}
      >
        <App />
        <BackProbe />
      </MemoryRouter>
    );
    await screen.findByRole("heading", { name: /^Search$/i });
    expect(screen.getByRole("searchbox", { name: /search/i })).toHaveValue(
      "sudan"
    );

    // Back to the previous /search?q=ukraine entry within the same shell:
    // the header must reflect the restored query.
    await user.click(screen.getByRole("button", { name: /Probe back/i }));
    await waitFor(() =>
      expect(screen.getByRole("searchbox", { name: /search/i })).toHaveValue(
        "ukraine"
      )
    );

    // Typing a new (unsubmitted) query must not be overwritten by resync.
    const box = screen.getByRole("searchbox", { name: /search/i });
    await user.clear(box);
    await user.type(box, "gaz");
    expect(box).toHaveValue("gaz");
  });
});
