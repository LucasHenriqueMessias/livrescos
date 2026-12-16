"use client";

import { useEffect } from "react";
import { RotateCcw, Sparkles } from "lucide-react";

interface ErrorContentProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorContent({ error, reset }: ErrorContentProps) {
  useEffect(() => {
    console.error("[livrescos] Erro inesperado na página.", error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 py-20 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full border border-gold/30 bg-gold/10 text-gold">
        <Sparkles className="h-6 w-6" aria-hidden="true" />
      </span>

      <p className="mt-6 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold">
        Algo saiu do céu
      </p>
      <h1 className="mt-3 font-serif text-3xl text-cream sm:text-4xl">
        Não foi possível carregar esta página
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Pode ser uma instabilidade passageira. Tente novamente — se continuar,
        volte ao início e explore o blog por lá.
      </p>

      <button type="button" onClick={reset} className="btn-gold mt-7">
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        Tentar novamente
      </button>
    </div>
  );
}
