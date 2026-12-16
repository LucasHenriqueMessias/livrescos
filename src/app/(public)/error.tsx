"use client";

import ErrorContent from "@/components/ui/ErrorContent";

interface PublicErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function PublicError({ error, reset }: PublicErrorProps) {
  return <ErrorContent error={error} reset={reset} />;
}
