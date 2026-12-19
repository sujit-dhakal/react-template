import { Loader2Icon } from "lucide-react";

import { cn } from "@/lib/utils";

interface LoadingStateProps {
  /** Visible text describing what is loading. */
  label?: string;
  className?: string;
}

export function LoadingState({
  label = "Loading…",
  className,
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center gap-3 p-8 text-sm text-muted-foreground",
        className,
      )}
    >
      <Loader2Icon aria-hidden="true" className="size-6 animate-spin" />
      <span>{label}</span>
    </div>
  );
}
