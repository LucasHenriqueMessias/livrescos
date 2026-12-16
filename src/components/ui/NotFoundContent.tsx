import Link from "next/link";
import { ArrowLeft, BookOpen, Moon } from "lucide-react";

export default function NotFoundContent() {
  return (
    <div className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
      <div className="relative">
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-gold/20 blur-2xl"
        />
        <div className="moon relative scale-90" />
      </div>

      <p className="mt-8 text-[10px] font-semibold uppercase tracking-[0.3em] text-gold">
        Erro 404
      </p>
      <h1 className="mt-3 font-serif text-3xl leading-tight text-cream sm:text-4xl">
        Essa página se perdeu entre as estrelas
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-muted">
        O link pode ter mudado ou a publicação ainda não existe. Que tal voltar
        ao feed e continuar a leitura por lá?
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-gold">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Voltar ao início
        </Link>
        <Link href="/generos" className="btn-ghost">
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          Explorar gêneros
        </Link>
      </div>

      <Moon className="mt-10 h-4 w-4 text-gold/40" aria-hidden="true" />
    </div>
  );
}
