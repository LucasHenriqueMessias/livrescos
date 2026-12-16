"use client";

import ErrorContent from "@/components/ui/ErrorContent";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: ErrorPageProps) {
  return (
    <main id="conteudo" className="flex flex-1 flex-col justify-center">
      <ErrorContent error={error} reset={reset} />
    </main>
  );
}
