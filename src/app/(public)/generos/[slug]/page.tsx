import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, Sparkles } from "lucide-react";
import { getGenres, getPostsByGenre } from "@/lib/firestore-queries";
import PostCard from "@/components/blog/PostCard";

interface GenrePageProps {
  params: Promise<{ slug: string }>;
}

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: GenrePageProps): Promise<Metadata> {
  const { slug } = await params;
  const genres = await getGenres().catch(() => []);
  const genre = genres.find((item) => item.slug === slug);

  if (!genre) {
    return { title: "Gênero não encontrado" };
  }

  return {
    title: `${genre.name} | Gêneros`,
    description: `Resenhas e publicações do gênero ${genre.name} no blog Livrescos.`,
  };
}

export default async function GenrePage({ params }: GenrePageProps) {
  const { slug } = await params;
  const genres = await getGenres();
  const genre = genres.find((item) => item.slug === slug);

  if (!genre) {
    notFound();
  }

  const posts = await getPostsByGenre(genre.id);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <Link
        href="/generos"
        className="inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-gold"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Todos os gêneros
      </Link>

      <header className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-gold">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Gênero literário
          </p>
          <h1 className="mt-3 font-serif text-4xl text-cream sm:text-5xl">
            {genre.name}
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
            Todas as resenhas e publicações do blog organizadas em{" "}
            {genre.name}.
          </p>
        </div>

        <span className="chip w-fit">
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          {posts.length} {posts.length === 1 ? "publicação" : "publicações"}
        </span>
      </header>

      <nav
        aria-label="Outros gêneros"
        className="mt-8 flex flex-wrap gap-2 border-y border-gold/10 py-4"
      >
        <Link
          href="/generos"
          className="rounded-full border border-gold/20 bg-surface/50 px-3 py-1.5 text-xs font-medium text-muted transition hover:border-gold/40 hover:text-gold"
        >
          Todos
        </Link>

        {genres.map((item) => (
          <Link
            key={item.id}
            href={`/generos/${item.slug}`}
            aria-current={item.id === genre.id ? "page" : undefined}
            className={
              item.id === genre.id
                ? "rounded-full bg-gold px-3 py-1.5 text-xs font-semibold text-night shadow-gold-glow"
                : "rounded-full border border-gold/20 bg-surface/50 px-3 py-1.5 text-xs font-medium text-muted transition hover:border-gold/40 hover:text-gold"
            }
          >
            {item.name}
          </Link>
        ))}
      </nav>

      {posts.length === 0 ? (
        <div className="glass-card mt-10 flex flex-col items-center px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-gold/25 bg-gold/10 text-gold">
            <BookOpen className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-2xl text-cream">
            Ainda não há publicações em {genre.name}
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
            Que tal sugerir um livro deste gênero para ser resenhado?
          </p>
          <Link href="/indique" className="btn-ghost mt-6">
            Indicar um livro
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post, index) => (
            <PostCard
              key={post.id}
              post={post}
              priority={index === 0}
              genreNames={[genre.name]}
            />
          ))}
        </div>
      )}
    </div>
  );
}
