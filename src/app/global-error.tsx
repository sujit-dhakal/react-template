"use client";

import "./globals.css";

import { useEffect } from "react";

import { ErrorState } from "@/components/shared/error-state";

interface GlobalErrorProps {
  error: unknown;
  retry: () => void;
}

/** Replaces the root layout when it fails, so it must render html and body. */
export default function GlobalError({ error, retry }: GlobalErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center antialiased">
        <ErrorState onRetry={retry} />
      </body>
    </html>
  );
}
