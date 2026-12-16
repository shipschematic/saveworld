import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import type { Crisis } from "../../domain/index";
import { ErrorState, LoadingState } from "../states/States";
import { isWebGLAvailable, usePrefersReducedMotion } from "./webgl";

type GlobeCanvasComponent = ComponentType<{
  crises: readonly Crisis[];
  selectedCrisisId: string | null;
  autoRotate: boolean;
  reducedMotion: boolean;
  onSelect: (crisis: Crisis, source: "globe") => void;
  onContextLost?: () => void;
}>;

function loadGlobeCanvas(): Promise<{ default: GlobeCanvasComponent }> {
  return import("./GlobeCanvas");
}

function GlobeError({ onRetry }: { onRetry: () => void }) {
  return (
    <ErrorState
      title="3D globe failed to load"
      description="The globe could not be initialised. The crisis list below remains available, and you can retry the globe or continue with the text list."
      onRetry={onRetry}
    />
  );
}

interface BoundaryProps {
  children: ReactNode;
  resetKey: number;
  onRetry: () => void;
}
interface BoundaryState {
  hasError: boolean;
}

/** Local boundary: a globe failure must not take down list/preview/nav. */
class GlobeErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: BoundaryProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return <GlobeError onRetry={this.props.onRetry} />;
    }
    return this.props.children;
  }
}

interface GlobeSectionProps {
  /** Crises with an approximate location (marker-eligible). */
  crises: readonly Crisis[];
  selectedCrisisId: string | null;
  onSelect: (crisis: Crisis, source: "globe") => void;
}

export default function GlobeSection({
  crises,
  selectedCrisisId,
  onSelect,
}: GlobeSectionProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [webglAvailable] = useState<boolean>(() => isWebGLAvailable());
  const [showGlobe, setShowGlobe] = useState(true);
  const [failed, setFailed] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  // Fresh lazy component per retry: React.lazy caches a rejected import,
  // so remounting the same component could never recover.
  const [GlobeCanvas, setGlobeCanvas] = useState<GlobeCanvasComponent>(() =>
    lazy(loadGlobeCanvas)
  );

  const handleRetry = useCallback(() => {
    setFailed(false);
    setResetKey((key) => key + 1);
    setGlobeCanvas(() => lazy(loadGlobeCanvas));
  }, []);

  const handleContextLost = useCallback(() => {
    setFailed(true);
  }, []);

  const renderGlobe =
    webglAvailable && showGlobe && !failed && crises.length > 0;

  return (
    <section aria-label="Crisis globe">
      <div className="flex flex-wrap items-center gap-3">
        {webglAvailable && !failed && crises.length > 0 ? (
          <button
            type="button"
            aria-pressed={!showGlobe}
            onClick={() => setShowGlobe((value) => !value)}
            className="border border-teal-800 bg-white px-3 py-1.5 text-sm font-semibold text-teal-900 hover:bg-teal-50"
          >
            {showGlobe ? "Show crisis list only" : "Show 3D globe"}
          </button>
        ) : null}
        <p role="status" className="text-sm text-slate-700">
          {crises.length === 0
            ? "No crises have approximate locations to plot. The crisis list below remains available."
            : !webglAvailable
              ? `3D globe unavailable (WebGL unavailable). The text list below gives the same crises and selection.${reducedMotion ? " Reduced-motion preference detected: auto-rotation off." : ""}`
              : failed
                ? "3D globe failed to initialise. The text list below remains available."
                : reducedMotion
                  ? "Reduced-motion preference detected: auto-rotation off. Drag to rotate, or use the crisis list below."
                  : "Drag to rotate the globe. Markers match the crisis list below; select a marker or a list item."}
        </p>
      </div>

      {renderGlobe ? (
        <>
          <div
            role="img"
            aria-label="Stylised 3D globe with crisis markers. Markers differ by shape, cue and size; every crisis is also available as a button in the list below. Globe positions are approximate and indicative only."
            className="mt-3 h-80 cursor-grab bg-slate-950 sm:h-96 lg:h-[28rem]"
          >
            <GlobeErrorBoundary resetKey={resetKey} onRetry={handleRetry}>
              <Suspense
                fallback={
                  <LoadingState label="Loading 3D globe — the crisis list below is available now" />
                }
              >
                <GlobeCanvas
                  crises={crises}
                  selectedCrisisId={selectedCrisisId}
                  autoRotate={!reducedMotion}
                  reducedMotion={reducedMotion}
                  onSelect={onSelect}
                  onContextLost={handleContextLost}
                />
              </Suspense>
            </GlobeErrorBoundary>
          </div>
          <p className="mt-2 text-sm text-slate-700">
            Graticule lines are latitude and longitude guides. Marker shape
            shows crisis category, a ring, spike or flat ring shows status, and
            marker size shows severity — the same encoding as the crisis list
            below. Marker positions are approximate.
          </p>
        </>
      ) : null}
      {failed ? (
        <div className="mt-3">
          <GlobeError onRetry={handleRetry} />
        </div>
      ) : null}
    </section>
  );
}
