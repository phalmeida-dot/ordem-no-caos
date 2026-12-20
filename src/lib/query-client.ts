import { QueryClient } from "@tanstack/react-query";

/**
 * QueryClient compartilhado (Fase 1.12): exportado em módulo próprio para que
 * o AuthContext possa limpar o cache na troca de identidade sem criar ciclo
 * de importação com App.tsx.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});
