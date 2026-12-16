import Link from "next/link";
import { ArrowLeft, BookOpen, Compass, Sparkles } from "lucide-react";
import { getPostsByType } from "@/lib/firestore-queries";
import PostCard from "@/components/blog/PostCard";
import { clampPercentage } from "@/lib/utils";

export const metadata = {
  title: "Diário de leitura",
  description:
    "Bastidores de leitura, metas literárias, progresso dos livros atuais e desabafos de leitora no diário pessoal de Livia.",
};

export const dynamic = "force-dynamic";

export default async function DiaryPage() {
  const diaryPosts = await getPostsByType("diary");

  const entriesWithProgress = diaryPosts.filter(
    (post) => typeof post.readingProgress === "number",
  );

  const averageProgress =
    entriesWithProgress.length > 0
      ? Math.round(
          entriesWithProgress.reduce(
            (total, post) => total + clampPercentage(post.readingProgress),
            0,
          ) / entriesWithProgress.length,
        )
      : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-gold"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Voltar ao início
      </Link>

      <header className="mt-8 grid gap-8 lg:grid-cols-[1.4fr_0.6fr] lg:items-end">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-950/50 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-cream">
            <Compass className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            Blog pessoal da Livia
          </p>

          <h1 className="mt-5 font-serif text-4xl leading-tight text-cream sm:text-5xl">
            Diário de leitura
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
            Um espaço mais íntimo e informal: metas literárias, progresso das
            leituras atuais, bastidores da rotina e desabafos de quem lê com o
            coração.
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-3">
          <div className="glass-card p-4">
            <dt className="text-[10px] uppercase tracking-[0.18em] text-muted">
              Entradas
            </dt>
            <dd className="mt-1 font-serif text-2xl text-gold">
              {diaryPosts.length}
            </dd>
          </div>

          <div className="glass-card p-4">
            <dt className="text-[10px] uppercase tracking-[0.18em] text-muted">
              Progresso médio
            </dt>
            <dd className="mt-1 font-serif text-2xl text-gold">
              {averageProgress === null ? "—" : `${averageProgress}%`}
            </dd>
          </div>
        </dl>
      </header>

      {diaryPosts.length === 0 ? (
        <div className="glass-card mt-10 flex flex-col items-center px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-gold/25 bg-gold/10 text-gold">
            <Sparkles className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-2xl text-cream">
            O diário começa em breve
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
            As primeiras entradas estão sendo escritas. Enquanto isso, confira
            as resenhas publicadas no feed.
          </p>
          <Link href="/" className="btn-ghost mt-6">
            Ver resenhas
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {diaryPosts.map((post, index) => (
            <PostCard key={post.id} post={post} priority={index === 0} />
          ))}
        </div>
      )}

      <div className="mt-14 flex flex-col items-center gap-3 rounded-3xl border border-gold/15 bg-surface/50 px-6 py-8 text-center">
        <BookOpen className="h-5 w-5 text-gold" aria-hidden="true" />
        <p className="text-sm text-muted">
          Quer acompanhar cada capítulo em tempo real? O widget{" "}
          <span className="text-cream">Lendo atualmente</span> fica sempre na
          home.
        </p>
        <Link href="/" className="text-xs font-semibold text-gold hover:text-gold-soft">
          Ver o que estou lendo agora →
        </Link>
      </div>
    </div>
  );
}
