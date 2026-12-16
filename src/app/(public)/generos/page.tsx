import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, BookOpen } from "lucide-react";
import { getGenres } from "@/lib/firestore-queries";

export const metadata: Metadata = {
  title: "Gêneros literários",
  description:
    "Explore resenhas e publicações do blog Livrescos por gênero: fantasia, romance, suspense, clássicos, literatura nacional e mais.",
};

export const dynamic = "force-dynamic";

export default async function GenresPage() {
  const genres = await getGenres();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-gold"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Voltar ao início
      </Link>

      <header className="mt-8 max-w-2xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-gold">
          Catálogo
        </p>
        <h1 className="mt-3 font-serif text-4xl text-cream sm:text-5xl">
          Gêneros literários
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
          Cada leitor tem o seu céu. Escolha o gênero que combina com o seu
          momento e descubra novas histórias.
        </p>
      </header>

      {genres.length === 0 ? (
        <div className="glass-card mt-10 flex flex-col items-center px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-gold/25 bg-gold/10 text-gold">
            <BookOpen className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-2xl text-cream">
            Nenhum gênero cadastrado ainda
          </h2>
          <p className="mt-2 max-w-md text-sm text-muted">
            Em breve as categorias estarão disponíveis. Enquanto isso, confira
            as últimas publicações no feed.
          </p>
          <Link href="/" className="btn-ghost mt-6">
            Ir para o feed
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {genres.map((genre, index) => (
            <Link
              key={genre.id}
              href={`/generos/${genre.slug}`}
              className="group relative overflow-hidden rounded-2xl border border-gold/15 bg-surface/60 p-6 transition duration-300 hover:border-gold/40 hover:shadow-gold-glow"
            >
              <span
                aria-hidden="true"
                className="font-serif text-4xl text-gold/20"
              >
                {String(index + 1).padStart(2, "0")}
              </span>

              <h2 className="mt-4 font-serif text-xl text-cream transition group-hover:text-gold">
                {genre.name}
              </h2>
              <p className="mt-1 text-xs text-muted">
                Explorar publicações do gênero
              </p>

              <ArrowUpRight
                className="absolute right-5 top-5 h-5 w-5 text-muted transition group-hover:text-gold"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
