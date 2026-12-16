import { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";

/**
 * Contains failures of the lazily loaded map chunk (for example a
 * failed script download) so the directory on the same page keeps
 * working. The map itself handles WebGL/style/tile failures inline;
 * this boundary is the last line of defence for load-time failures.
 */
export default class MapErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Intentionally silent: the inline notice below is the user-facing
    // explanation, and the directory remains available.
  }

  render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <div
        role="alert"
        className="rounded-md border border-amber-300 bg-amber-50 p-4 text-slate-800"
      >
        <p className="font-semibold">Operational map unavailable.</p>
        <p className="mt-1 max-w-prose text-sm">
          The map could not be loaded. The crisis directory below is complete
          and remains usable without the map — every crisis on the map is listed
          there.
        </p>
        <button
          type="button"
          onClick={() => this.setState({ failed: false })}
          className="mt-3 inline-flex min-h-11 items-center rounded-md bg-teal-800 px-4 py-2 font-semibold text-white hover:bg-teal-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
        >
          Try map again
        </button>
      </div>
    );
  }
}
