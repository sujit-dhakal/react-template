"use client";

import { useEffect } from "react";

import { ErrorState } from "@/components/shared/error-state";

interface RouteErrorProps {
  error: unknown;
  retry: () => void;
}

export default function RouteError({ error, retry }: RouteErrorProps) {
  useEffect(() => {
    // Server errors arrive with a generic message and a `digest` to match server logs.
    console.error(error);
  }, [error]);

  return (
    <main className="flex flex-1 items-center justify-center">
      <ErrorState onRetry={retry} />
    </main>
  );
}
