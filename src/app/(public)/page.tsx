import Link from "next/link";
import { ArrowRight, BookOpen, Compass, Flame, Sparkles } from "lucide-react";
import {
  getGenres,
  getPublishedPosts,
  getSiteSettings,
} from "@/lib/firestore-queries";
import PostCard from "@/components/blog/PostCard";
import CoverImage from "@/components/ui/CoverImage";
import SectionHeading from "@/components/ui/SectionHeading";
import { clampPercentage } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [posts, genres, settings] = await Promise.all([
    getPublishedPosts(),
    getGenres(),
    getSiteSettings(),
  ]);

  const genreNamesById = new Map(
    genres.map((genre) => [genre.id, genre.name] as const),
  );

  const reading = settings?.currentlyReading;
  const showCurrentlyReading = Boolean(reading?.active && reading.bookTitle);
  const readingProgress = clampPercentage(reading?.progressPercentage);
  const partnershipCount = posts.filter((post) => post.isPartnership).length;

  return (
    <div className="overflow-hidden">
      {/* HERO */}
      <section className="relative">
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pt-20 lg:px-8 lg:pb-24">
          <div className="grid items-center gap-14 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-gold/25 bg-gold/5 px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-gold">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Blog literário de Livia
              </p>

              <h1 className="mt-6 font-serif text-4xl leading-[1.08] text-cream sm:text-5xl lg:text-6xl">
                Toda história deixa uma{" "}
                <span className="gold-text">constelação</span> em nós.
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
                Resenhas honestas, diário de leitura e parcerias com autores.
                Um cantinho para quem escolhe o próximo livro olhando para o
                céu.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="#ultimas" className="btn-gold">
                  Explorar resenhas
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link href="/diario" className="btn-ghost">
                  <Compass className="h-4 w-4" aria-hidden="true" />
                  Diário de leitura
                </Link>
              </div>

              <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-gold/10 pt-6">
                <div>
                  <dt className="text-[10px] uppercase tracking-[0.18em] text-muted">
                    Publicações
                  </dt>
                  <dd className="mt-1 font-serif text-2xl text-gold">
                    {posts.length}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-[0.18em] text-muted">
                    Gêneros
                  </dt>
                  <dd className="mt-1 font-serif text-2xl text-gold">
                    {genres.length}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-[0.18em] text-muted">
                    Parcerias
                  </dt>
                  <dd className="mt-1 font-serif text-2xl text-gold">
                    {partnershipCount}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="relative mx-auto hidden aspect-square w-full max-w-md items-center justify-center lg:flex">
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-full border border-gold/15"
              />
              <div
                aria-hidden="true"
                className="absolute inset-8 rounded-full border border-gold/10"
              />
              <div
                aria-hidden="true"
                className="absolute inset-16 rounded-full border border-dashed border-gold/10"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_center,rgba(245,199,103,0.14),transparent_65%)]"
              />

              <div className="relative">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-gold/20 blur-3xl"
                />
                <div className="moon relative" />
              </div>

              <div className="absolute bottom-4 left-1/2 w-64 -translate-x-1/2 text-center">
                <p className="font-serif text-lg italic leading-snug text-cream/90">
                  “Há histórias que só fazem sentido sob o céu aberto.”
                </p>
                <p className="mt-2 text-[10px] uppercase tracking-[0.3em] text-muted">
                  Livrescos
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="space-y-20 pb-24">
        {/* LENDO ATUALMENTE */}
        {showCurrentlyReading && reading && (
          <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="glass-card relative overflow-hidden p-5 sm:p-8">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-gold/10 blur-3xl"
              />

              <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
                <div className="relative h-44 w-28 shrink-0 overflow-hidden rounded-xl border border-gold/25 shadow-gold-glow sm:h-52 sm:w-36">
                  <CoverImage
                    src={reading.coverUrl}
                    alt={`Capa de ${reading.bookTitle}`}
                    sizes="144px"
                  />
                </div>

                <div className="flex-1">
                  <p className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold">
                    <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                    Lendo agora
                  </p>

                  <h2 className="mt-3 font-serif text-2xl text-cream sm:text-3xl">
                    {reading.bookTitle}
                  </h2>
                  <p className="mt-1 text-sm text-muted">{reading.author}</p>

                  <div className="mt-5 max-w-md">
                    <div className="flex items-center justify-between text-xs text-muted">
                      <span>Progresso da leitura</span>
                      <span className="font-semibold text-gold">
                        {readingProgress}%
                      </span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-night/80 ring-1 ring-inset ring-gold/15">
                      <div
                        className="h-full rounded-full bg-gold-gradient transition-[width] duration-500"
                        style={{ width: `${readingProgress}%` }}
                      />
                    </div>
                  </div>
                </div>

                <Link href="/diario" className="btn-ghost shrink-0">
                  Acompanhar no diário
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* GÊNEROS */}
        <section id="generos" className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Explore"
            title="Gêneros literários"
            description="Da fantasia épica aos clássicos que atravessam gerações — encontre a próxima leitura pelo clima que você quer sentir."
            action={
              <Link
                href="/generos"
                className="inline-flex items-center gap-1 text-sm font-medium text-gold transition hover:text-gold-soft"
              >
                Ver todos
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />

          {genres.length === 0 ? (
            <p className="mt-6 text-sm text-muted">
              Os gêneros serão cadastrados em breve.
            </p>
          ) : (
            <div className="mt-7 flex flex-wrap gap-2.5">
              {genres.map((genre) => (
                <Link
                  key={genre.id}
                  href={`/generos/${genre.slug}`}
                  className="rounded-full border border-gold/20 bg-surface/60 px-4 py-2 text-sm font-medium text-muted transition hover:border-gold/50 hover:bg-gold/10 hover:text-gold"
                >
                  {genre.name}
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* FEED */}
        <section id="ultimas" className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Feed"
            title="Últimas do blog"
            description="Resenhas, diários e bastidores de leitura — tudo no mesmo céu."
            action={
              <span className="text-xs text-muted">
                {posts.length}{" "}
                {posts.length === 1 ? "publicação" : "publicações"}
              </span>
            }
          />

          {posts.length === 0 ? (
            <div className="glass-card mt-8 flex flex-col items-center px-6 py-16 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full border border-gold/25 bg-gold/10 text-gold">
                <BookOpen className="h-6 w-6" aria-hidden="true" />
              </span>
              <h3 className="mt-5 font-serif text-2xl text-cream">
                O céu ainda está sendo escrito
              </h3>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
                As primeiras resenhas estão a caminho. Enquanto isso, você pode
                indicar um livro para aparecer por aqui.
              </p>
              <Link href="/indique" className="btn-ghost mt-6">
                Indicar um livro
              </Link>
            </div>
          ) : (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((post, index) => (
                <PostCard
                  key={post.id}
                  post={post}
                  priority={index === 0}
                  genreNames={(post.genreIds ?? [])
                    .map((genreId) => genreNamesById.get(genreId))
                    .filter((name): name is string => Boolean(name))}
                />
              ))}
            </div>
          )}
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-gold/20 bg-gradient-to-br from-surface/80 via-midnight/80 to-night px-6 py-12 text-center shadow-card sm:px-12 sm:py-16">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-20 -top-24 h-64 w-64 rounded-full bg-gold/10 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -right-16 h-64 w-64 rounded-full bg-indigo-700/15 blur-3xl"
            />

            <Sparkles
              className="mx-auto h-6 w-6 text-gold"
              aria-hidden="true"
            />
            <h2 className="mt-4 font-serif text-3xl text-cream sm:text-4xl">
              Qual livro você quer ver por aqui?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
              Sua indicação pode virar a próxima resenha. Conte o motivo e eu
              leio com atenção — prometo.
            </p>
            <Link href="/indique" className="btn-gold mt-7">
              Indicar um livro
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
