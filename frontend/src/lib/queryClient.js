import { QueryClient } from "@tanstack/react-query";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Don't refetch on window focus in dev — too noisy
      refetchOnWindowFocus: false,
      // Retry once on failure (not 3x)
      retry: 1,
      // Data considered fresh for 30s
      staleTime: 30_000,
    },
    mutations: {
      retry: 0,
    },
  },
});

export default queryClient;
