import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useId,
  useRef,
  useState,
  type ComponentType,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import type { Crisis } from "../../domain/index";
import { ErrorState, LoadingState } from "../states/States";
import type { GlobeRotateDirection } from "./globe-framing";
import { isWebGLAvailable, usePrefersReducedMotion } from "./webgl";

type GlobeCanvasComponent = ComponentType<{
  crises: readonly Crisis[];
  selectedCrisisId: string | null;
  autoRotate: boolean;
  reducedMotion: boolean;
  onSelect: (crisis: Crisis, source: "globe") => void;
  onContextLost?: () => void;
  onRegisterRotate?: (
    rotate: ((direction: GlobeRotateDirection) => void) | null
  ) => void;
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

  // Keyboard/button rotation (ticket 39, ISSUE-038): the canvas registers
  // a rotate handler with the same spin/tilt state as pointer drag, so
  // non-pointer users rotate the globe in labelled steps. Selection
  // equivalence stays with the crisis list buttons below.
  const rotateHandlerRef = useRef<
    ((direction: GlobeRotateDirection) => void) | null
  >(null);
  const [rotateReady, setRotateReady] = useState(false);
  const handleRegisterRotate = useCallback(
    (rotate: ((direction: GlobeRotateDirection) => void) | null) => {
      rotateHandlerRef.current = rotate;
      setRotateReady(rotate !== null);
    },
    []
  );
  const rotateGlobe = useCallback((direction: GlobeRotateDirection) => {
    rotateHandlerRef.current?.(direction);
  }, []);
  const baseId = useId().replace(/:/g, "");
  const legendId = `${baseId}-globe-legend`;
  const instructionsId = `${baseId}-globe-instructions`;

  const handleGlobeKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const directions: Record<string, GlobeRotateDirection> = {
      ArrowLeft: "left",
      ArrowRight: "right",
      ArrowUp: "up",
      ArrowDown: "down",
    };
    const direction = directions[event.key];
    if (!direction) return;
    event.preventDefault();
    rotateGlobe(direction);
  };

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
            className="min-h-11 border border-teal-800 bg-white px-4 py-2 text-sm font-semibold text-teal-900 hover:bg-teal-50"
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
                  ? "Reduced-motion preference detected: auto-rotation off. Drag to rotate, use the rotate buttons, press arrow keys on the globe, or use the crisis list below."
                  : "Drag to rotate the globe, use the rotate buttons, or press arrow keys on the globe. Markers match the crisis list below; select a marker or a list item."}
        </p>
      </div>

      {renderGlobe ? (
        <>
          <div
            className="mt-3 flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Rotate globe"
          >
            {(
              [
                ["left", "Rotate globe left"],
                ["right", "Rotate globe right"],
                ["up", "Rotate globe up"],
                ["down", "Rotate globe down"],
              ] as Array<[GlobeRotateDirection, string]>
            ).map(([direction, label]) => (
              <button
                key={direction}
                type="button"
                disabled={!rotateReady}
                onClick={() => rotateGlobe(direction)}
                className="inline-flex min-h-11 min-w-11 items-center justify-center border border-teal-800 bg-white px-3 py-2 text-sm font-semibold text-teal-900 hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {label}
              </button>
            ))}
          </div>
          <div
            role="group"
            aria-label="Interactive 3D Earth globe with crisis markers. Markers differ by shape, cue and size; every crisis is also available as a button in the list below. Globe positions are approximate and indicative only."
            aria-describedby={`${legendId} ${instructionsId}`}
            tabIndex={0}
            onKeyDown={handleGlobeKeyDown}
            className="mt-3 h-80 cursor-grab bg-slate-950 sm:h-96 lg:h-[28rem]"
            style={{
              // Subtle depth behind the globe; stays within a few RGB
              // steps of slate-950 so the framing pixel threshold holds.
              backgroundImage:
                "radial-gradient(circle at 50% 45%, #0a1428 0%, #020617 70%)",
            }}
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
                  onRegisterRotate={handleRegisterRotate}
                />
              </Suspense>
            </GlobeErrorBoundary>
          </div>
          <p id={legendId} className="mt-2 text-sm text-slate-700">
            Graticule lines are latitude and longitude guides on the Earth.
            Marker shape shows crisis category, a ring, spike or flat ring shows
            status, and marker size shows severity — the same encoding as the
            crisis list below. Marker positions are approximate.
          </p>
          <p id={instructionsId} className="mt-1 text-sm text-slate-700">
            Keyboard: focus the globe, then use the arrow keys to rotate it.
            Pointer: drag the globe to rotate. Selection: choose a marker on the
            globe or a crisis from the list below; both open the same preview
            and update the shareable link. Every crisis in the list carries the
            same category, status, severity and freshness in text.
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
