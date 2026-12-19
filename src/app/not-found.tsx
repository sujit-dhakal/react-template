import { FileQuestionIcon } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex flex-1 items-center justify-center">
      <EmptyState
        icon={<FileQuestionIcon />}
        title="Page not found"
        description="The page you are looking for does not exist or has been moved."
        action={
          <Button asChild variant="outline">
            <Link href="/">Go to home page</Link>
          </Button>
        }
      />
    </main>
  );
}
