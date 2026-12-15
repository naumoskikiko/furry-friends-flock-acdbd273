import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 3 * 60 * 1000, // 3 min — cache-first
        gcTime: 10 * 60 * 1000, // 10 min garbage collection
        refetchOnWindowFocus: false,
        // Retry transient failures (network drops, 5xx) up to 2x with backoff.
        // React Query auto-pauses fetches while offline and resumes on reconnect.
        retry: 2,
        retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
        networkMode: "offlineFirst",
      },
      mutations: {
        // Mutations queued while offline are paused and replayed on reconnect.
        retry: 1,
        networkMode: "offlineFirst",
      },
    },
  });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
  });

  return router;
};
