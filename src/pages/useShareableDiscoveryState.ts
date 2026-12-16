import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";

/**
 * Shared URL-backed discovery-state core (tickets 31/33): state is parsed
 * from the current search params on every render, so refresh, shared
 * links and Back/Forward restore the same view. History semantics mirror
 * the crisis hook: text typing replaces the current entry (no history
 * entry per keystroke); toggles, selects, clear-filters and selection
 * push a new entry.
 */
export function toggleValue<T>(values: readonly T[], value: T): T[] {
  return values.includes(value)
    ? values.filter((v) => v !== value)
    : [...values, value];
}

export function useShareableDiscoveryState<S>(
  parse: (params: URLSearchParams) => S,
  apply: (params: URLSearchParams, state: S) => URLSearchParams
) {
  const [searchParams, setSearchParams] = useSearchParams();

  const state: S = useMemo(
    () => parse(new URLSearchParams(searchParams)),
    [searchParams, parse]
  );

  const update = useCallback(
    (mutate: (state: S) => S, replace: boolean) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          return apply(params, mutate(parse(params)));
        },
        { replace }
      );
    },
    [apply, parse, setSearchParams]
  );

  return { state, update };
}
