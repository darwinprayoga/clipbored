"use client";

import { useEffect } from "react";
import { ErrorRecovery } from "@/components/error-recovery";

// Renders when the root layout itself fails, so it must bring its own <html>.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body>
        <ErrorRecovery error={error} reset={reset} />
      </body>
    </html>
  );
}
