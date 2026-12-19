"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import type { ReactNode } from "react";

import { MuiProvider } from "@/components/mui/mui-provider";
import { getQueryClient } from "@/lib/query/query-client";

interface ProvidersProps {
  children: ReactNode;
}

/** Client-side providers shared by the whole application. */
export function Providers({ children }: ProvidersProps) {
  const queryClient = getQueryClient();

  return (
    <QueryClientProvider client={queryClient}>
      <MuiProvider>{children}</MuiProvider>
      {/* Rendered only in development; excluded from production bundles. */}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
