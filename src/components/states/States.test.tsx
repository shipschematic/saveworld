import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ErrorBoundary } from "./ErrorBoundary";
import { EmptyState, ErrorState, LoadingState } from "./States";

describe("loading, error and empty states", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("loading state is announced as status with label", () => {
    render(<LoadingState label="Loading page" />);
    expect(screen.getByRole("status")).toHaveTextContent(/loading page/i);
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
