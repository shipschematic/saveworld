import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { ErrorState, LoadingState } from "../components/states/States";
import type { DomainDataset } from "../domain/schemas";
import { fetchDataset } from "./dataset-client";

export const DATASET_QUERY_KEY = ["dataset"] as const;

/**
 * Loads the public dataset from the D1-backed API. On failure the
 * query is in an error state — there is intentionally no fallback to
 * bundled sample data, which must never be presented as live (§5).
 */
export function useDataset() {
  return useQuery<DomainDataset>({
    queryKey: DATASET_QUERY_KEY,
    queryFn: ({ signal }) => fetchDataset(signal),
  });
}

/**
 * Render-prop gate for pages that need the dataset: pending renders
 * {@link LoadingState}, error renders {@link ErrorState} with retry,
 * success renders `children(data)`.
 */
export function DatasetGate({
  children,
}: {
  children: (dataset: DomainDataset) => ReactNode;
}) {
  const { data, isPending, isError, refetch } = useDataset();

  if (isPending) {
    return <LoadingState label="Loading data" />;
  }
  if (isError || !data) {
    return (
      <ErrorState
        title="Data could not be loaded"
        description="The live dataset could not be loaded from the data service. Nothing here is shown from sample data, so no stale information is presented as current. Try again, or check your connection."
        onRetry={() => {
          void refetch();
        }}
      />
    );
  }
  return <>{children(data)}</>;
}
