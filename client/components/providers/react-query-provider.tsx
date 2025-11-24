/**
 * React Query Provider - DataTrack
 *
 * Client-side wrapper for React Query
 * Needed because QueryClient must be created in a client component
 *
 * @author DataTrack Team
 * @date November 24, 2025
 */

'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactNode, useState } from 'react';

// ============================================================================
// COMPONENT
// ============================================================================

export function ReactQueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000, // 1 minute
        refetchOnWindowFocus: false,
        retry: 1,
      },
    },
  }));

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}

export default ReactQueryProvider;
