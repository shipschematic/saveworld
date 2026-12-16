import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ErrorBoundary } from "./ErrorBoundary";
import { EmptyState, ErrorState, LoadingState, Skeleton } from "./States";

describe("loading, error and empty states", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("loading state is announced as status with label", () => {
    const { container } = render(<LoadingState label="Loading page" />);
    expect(screen.getByRole("status")).toHaveTextContent(/loading page/i);
    // Skeleton blocks are decorative; the status text carries the meaning.
    expect(container.querySelectorAll(".skeleton").length).toBeGreaterThan(0);
    expect(container.querySelector(".skeleton")).toHaveAttribute(
      "aria-hidden",
      "true"
    );
  });

  it("skeleton is composable and always hidden from assistive technology", () => {
    const { container } = render(<Skeleton className="h-4 w-1/2" />);
    const block = container.firstElementChild;
    expect(block).toHaveClass("skeleton", "h-4", "w-1/2");
    expect(block).toHaveAttribute("aria-hidden", "true");
  });

  it("error state is alert with accessible retry button", async () => {
    const onRetry = vi.fn();
    render(<ErrorState onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /something went wrong/i })
    ).toBeInTheDocument();
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("empty state shows title and explanation", () => {
    render(
      <EmptyState
        title="No crises listed yet"
        description="This does not mean no need exists."
      />
    );
    expect(
      screen.getByRole("heading", { name: /no crises listed yet/i })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/does not mean no need exists/i)
    ).toBeInTheDocument();
  });

  it("empty state offers structured next actions", () => {
    render(
      <EmptyState
        title="No organizations listed yet"
        description="Adjust the filters or browse every organization."
        actions={<a href="/organizations">Browse all organizations</a>}
      />
    );
    expect(
      screen.getByRole("link", { name: /browse all organizations/i })
    ).toBeInTheDocument();
  });

  it("multiple empty states produce unique heading ids", () => {
    const { container } = render(
      <>
        <EmptyState title="No crises listed yet" />
        <EmptyState title="No organizations listed yet" />
      </>
    );
    const headings = container.querySelectorAll("h2");
    const ids = [...headings].map((h) => h.id);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
    expect(ids.every((id) => id.length > 0)).toBe(true);
    const sections = container.querySelectorAll("section");
    expect(sections[0]?.getAttribute("aria-labelledby")).toBe(ids[0]);
    expect(sections[1]?.getAttribute("aria-labelledby")).toBe(ids[1]);
  });

  it("error boundary shows error state and retry recovers", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    let shouldThrow = true;
    function Flaky() {
      if (shouldThrow) {
        throw new Error("boom");
      }
      return <p>Recovered content</p>;
    }
    render(
      <ErrorBoundary>
        <Flaky />
      </ErrorBoundary>
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();
    shouldThrow = false;
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: /try again/i }));
    expect(screen.getByText("Recovered content")).toBeInTheDocument();
  });
});
