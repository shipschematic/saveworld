import { QueryClient } from "@tanstack/react-query";

/** App-wide TanStack Query client (spec §4.1 data layer). */
export function createAppQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: 1,
        staleTime: 60_000,
      },
    },
  });
}
