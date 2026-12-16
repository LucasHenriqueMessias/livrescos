import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookMarked,
  CalendarDays,
  Clock,
  ExternalLink,
  Sparkles,
} from "lucide-react";
import {
  getApprovedComments,
  getGenres,
  getPostBySlug,
} from "@/lib/firestore-queries";
import { clampPercentage, formatDate, readingTime } from "@/lib/utils";
import type { CommentView } from "@/types";
import CoverImage from "@/components/ui/CoverImage";
import StarRating from "@/components/ui/StarRating";
import LikeButton from "@/components/blog/LikeButton";
import CommentSection from "@/components/blog/CommentSection";

interface PostPageProps {
  params: Promise<{ slug: string }>;
}

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: PostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug).catch(() => null);

  if (!post) {
    return { title: "Publicação não encontrada" };
  }

  const publishedTime =
    post.createdAt && typeof post.createdAt.toDate === "function"
      ? post.createdAt.toDate().toISOString()
      : undefined;

  return {
    title: post.title,
    description: post.excerpt,
    alternates: {
      canonical: `/post/${post.slug}`,
    },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      publishedTime,
      images: post.coverImageUrl
        ? [{ url: post.coverImageUrl, alt: post.title }]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt,
      images: post.coverImageUrl ? [post.coverImageUrl] : undefined,
    },
  };
}

export default async function PostPage({ params }: PostPageProps) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post || !post.published) {
    notFound();
  }

  const [genres, comments] = await Promise.all([
    getGenres(),
    getApprovedComments(post.id),
  ]);

  const isReview = post.type === "review";
  const isDiary = post.type === "diary";
  const progress = clampPercentage(post.readingProgress);
  const publishedLabel = formatDate(post.createdAt);
  const minutes = readingTime(post.content);

  const postGenres = genres.filter((genre) =>
    post.genreIds?.includes(genre.id),
  );

  const commentViews: CommentView[] = comments.map((comment) => ({
    id: comment.id,
    authorName: comment.authorName,
    authorInstagram: comment.authorInstagram,
    content: comment.content,
    createdAtLabel: formatDate(comment.createdAt),
  }));

  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-gold"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Voltar ao feed
      </Link>

      <header className="mt-8">
        <div className="flex flex-wrap items-center gap-2">
          {isReview ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-gold/30 bg-surface/70 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-gold">
              <BookMarked className="h-3 w-3" aria-hidden="true" />
              Resenha literária
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-400/30 bg-indigo-950/60 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-cream">
              <Sparkles className="h-3 w-3 text-gold" aria-hidden="true" />
              Diário de leitura
            </span>
          )}

          {post.isPartnership && (
            <span className="inline-flex items-center gap-1 rounded-full bg-gold px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-night shadow-gold-glow">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Parceria
            </span>
          )}
        </div>

        <h1 className="mt-5 font-serif text-3xl leading-[1.15] text-cream sm:text-4xl lg:text-5xl">
          {post.title}
        </h1>

        {isReview && post.bookAuthor && (
          <p className="mt-4 font-serif text-lg italic text-gold">
            por {post.bookAuthor}
          </p>
        )}

        {isReview && post.bookTitle && (
          <p className="mt-1 text-sm text-muted">
            Resenha de{" "}
            <span className="font-medium text-cream">{post.bookTitle}</span>
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 text-xs text-muted">
          {publishedLabel && (
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays
                className="h-3.5 w-3.5 text-gold/70"
                aria-hidden="true"
              />
              {publishedLabel}
            </span>
          )}

          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-gold/70" aria-hidden="true" />
            {minutes} min de leitura
          </span>

          {isReview && typeof post.rating === "number" && post.rating > 0 && (
            <StarRating rating={post.rating} size="sm" showValue />
          )}

          {isDiary && typeof post.readingProgress === "number" && (
            <span className="chip">
              Progresso: {progress}%
            </span>
          )}
        </div>

        {postGenres.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-2">
            {postGenres.map((genre) => (
              <li key={genre.id}>
                <Link
                  href={`/generos/${genre.slug}`}
                  className="chip transition hover:border-gold/40 hover:text-gold"
                >
                  {genre.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </header>

      <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-3xl border border-gold/20 bg-night shadow-card">
        <CoverImage
          src={post.coverImageUrl}
          alt={`Capa de ${post.bookTitle ?? post.title}`}
          priority
          sizes="(max-width: 768px) 100vw, 768px"
        />
      </div>

      {isDiary && typeof post.readingProgress === "number" && (
        <div className="mt-6 rounded-2xl border border-gold/15 bg-surface/50 px-5 py-4">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>
              {post.currentBook
                ? `Lendo ${post.currentBook}`
                : "Progresso da leitura"}
            </span>
            <span className="font-semibold text-gold">{progress}%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-night/80 ring-1 ring-inset ring-gold/15">
            <div
              className="h-full rounded-full bg-gold-gradient"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      <div
        className="prose prose-invert prose-lg mt-10 max-w-none"
        dangerouslySetInnerHTML={{ __html: post.content }}
      />

      {post.amazonAffiliateUrl && (
        <aside className="mt-10 flex flex-col gap-4 rounded-2xl border border-gold/25 bg-gradient-to-br from-surface/80 to-night p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-serif text-lg text-gold">
              Quer ler este livro?
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Compre pelo link de afiliado e apoie o trabalho do Livrescos sem
              pagar nada a mais por isso.
            </p>
          </div>

          <a
            href={post.amazonAffiliateUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-gold shrink-0"
          >
            Comprar na Amazon
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        </aside>
      )}

      <div className="mt-10 flex flex-col items-center gap-4 border-y border-gold/10 py-8 text-center">
        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-muted">
          Essa leitura te marcou?
        </p>

        <LikeButton
          key={post.id}
          postId={post.id}
          initialLikes={post.likesCount ?? 0}
        />

        <Link
          href="/indique"
          className="text-xs text-muted transition hover:text-gold"
        >
          Indique o próximo livro do blog →
        </Link>
      </div>

      <div className="mt-10">
        <CommentSection
          key={post.id}
          postId={post.id}
          initialComments={commentViews}
        />
      </div>

      <div className="mt-10">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-gold"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Voltar ao feed
        </Link>
      </div>
    </article>
  );
}
