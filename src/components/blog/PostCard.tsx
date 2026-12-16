import Link from "next/link";
import {
  ArrowUpRight,
  BookMarked,
  CalendarDays,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import type { Post } from "@/types";
import { clampPercentage, cn, formatDate } from "@/lib/utils";
import CoverImage from "@/components/ui/CoverImage";
import StarRating from "@/components/ui/StarRating";
import LikeButton from "@/components/blog/LikeButton";

interface PostCardProps {
  post: Post;
  genreNames?: string[];
  priority?: boolean;
}

const badgeBase =
  "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] backdrop-blur-md";

export default function PostCard({
  post,
  genreNames = [],
  priority = false,
}: PostCardProps) {
  const isReview = post.type === "review";
  const publishedLabel = formatDate(post.createdAt, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const progress = clampPercentage(post.readingProgress);

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-gold/15 bg-surface/70 shadow-card backdrop-blur-md transition duration-300 hover:border-gold/40 hover:shadow-gold-glow">
      <Link
        href={`/post/${post.slug}`}
        aria-label={`Ler: ${post.title}`}
        className="relative block aspect-[16/10] overflow-hidden bg-night"
      >
        <CoverImage
          src={post.coverImageUrl}
          alt={`Capa de ${post.bookTitle ?? post.title}`}
          priority={priority}
          className="transition duration-500 group-hover:scale-[1.03]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-surface via-surface/15 to-transparent"
        />

        <div className="absolute inset-x-4 top-4 flex flex-wrap gap-2">
          {isReview ? (
            <span
              className={cn(
                badgeBase,
                "border border-gold/30 bg-night/80 text-gold",
              )}
            >
              <BookMarked className="h-3 w-3" aria-hidden="true" />
              Resenha
            </span>
          ) : (
            <span
              className={cn(
                badgeBase,
                "border border-indigo-400/30 bg-indigo-950/80 text-cream",
              )}
            >
              <Sparkles className="h-3 w-3 text-gold" aria-hidden="true" />
              Diário
            </span>
          )}

          {post.isPartnership && (
            <span className={cn(badgeBase, "bg-gold text-night shadow-gold-glow")}>
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Parceria
            </span>
          )}
        </div>

        {isReview && typeof post.rating === "number" && post.rating > 0 && (
          <div className="absolute bottom-4 right-4 rounded-full border border-gold/30 bg-night/85 px-2.5 py-1 backdrop-blur">
            <StarRating rating={post.rating} size="sm" showValue />
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] uppercase tracking-[0.12em] text-muted">
          {isReview && post.bookAuthor && (
            <span className="font-semibold text-gold/80">{post.bookAuthor}</span>
          )}

          {publishedLabel && (
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3 w-3 text-gold/60" aria-hidden="true" />
              {publishedLabel}
            </span>
          )}
        </div>

        <h3 className="mt-3 font-serif text-xl font-semibold leading-snug text-cream">
          <Link
            href={`/post/${post.slug}`}
            className="transition hover:text-gold"
          >
            {post.title}
          </Link>
        </h3>

        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">
          {post.excerpt}
        </p>

        {!isReview &&
          (post.currentBook || typeof post.readingProgress === "number") && (
            <div className="mt-4 rounded-xl border border-gold/10 bg-night/40 px-3 py-2.5">
              {post.currentBook && (
                <p className="text-[11px] text-muted">
                  Lendo{" "}
                  <span className="font-medium text-cream">
                    {post.currentBook}
                  </span>
                </p>
              )}

              {typeof post.readingProgress === "number" && (
                <div className="mt-2">
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-muted">
                    <span>Progresso</span>
                    <span className="font-semibold text-gold">{progress}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface">
                    <div
                      className="h-full rounded-full bg-gold-gradient"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

        {genreNames.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {genreNames.slice(0, 3).map((genreName) => (
              <li key={genreName} className="chip">
                {genreName}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto">
          <div className="mt-5 flex items-center justify-between gap-3 border-t border-gold/10 pt-4">
            <div className="flex items-center gap-4">
              <LikeButton
                postId={post.id}
                initialLikes={post.likesCount ?? 0}
                variant="compact"
              />
              <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                <MessageCircle
                  className="h-4 w-4 text-gold/60"
                  aria-hidden="true"
                />
                {post.commentsCount ?? 0}
              </span>
            </div>

            <Link
              href={`/post/${post.slug}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-gold transition hover:text-gold-soft"
            >
              Ler mais
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
