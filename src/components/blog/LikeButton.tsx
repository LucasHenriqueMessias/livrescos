"use client";

import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { incrementLike } from "@/lib/firestore-queries";
import { cn, hasLikedPost, markPostAsLiked } from "@/lib/utils";

interface LikeButtonProps {
  postId: string;
  initialLikes: number;
  variant?: "default" | "compact";
  className?: string;
}

export default function LikeButton({
  postId,
  initialLikes,
  variant = "default",
  className,
}: LikeButtonProps) {
  const [likes, setLikes] = useState(initialLikes);
  const [liked, setLiked] = useState(false);
  const [pending, setPending] = useState(false);
  const [justLiked, setJustLiked] = useState(false);

  useEffect(() => {
    setLiked(hasLikedPost(postId));
  }, [postId]);

  useEffect(() => {
    if (!justLiked) {
      return;
    }

    const timeout = window.setTimeout(() => setJustLiked(false), 600);
    return () => window.clearTimeout(timeout);
  }, [justLiked]);

  async function handleLike() {
    if (liked || pending) {
      return;
    }

    setPending(true);
    setLikes((current) => current + 1);
    setLiked(true);

    try {
      await incrementLike(postId);
      markPostAsLiked(postId);
      setJustLiked(true);
    } catch (error) {
      console.error("[livrescos] Não foi possível registrar a curtida.", error);
      setLikes((current) => Math.max(0, current - 1));
      setLiked(false);
    } finally {
      setPending(false);
    }
  }

  const heartClassName = cn(
    "transition-transform duration-300",
    variant === "compact" ? "h-4 w-4" : "h-5 w-5",
    liked ? "fill-rose-400 text-rose-400" : "text-current",
    justLiked && "scale-125",
  );

  if (variant === "compact") {
    return (
      <button
        type="button"
        onClick={handleLike}
        disabled={liked}
        aria-pressed={liked}
        aria-label={
          liked
            ? `Você já curtiu esta publicação (${likes} curtidas)`
            : `Curtir esta publicação (${likes} curtidas)`
        }
        className={cn(
          "inline-flex items-center gap-1.5 text-xs font-medium transition",
          liked ? "text-rose-300" : "text-muted hover:text-rose-300",
          className,
        )}
      >
        <Heart aria-hidden="true" className={heartClassName} />
        <span>{likes}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleLike}
      disabled={liked}
      aria-pressed={liked}
      aria-label={
        liked
          ? `Você já curtiu esta publicação (${likes} curtidas)`
          : `Curtir esta publicação (${likes} curtidas)`
      }
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-medium transition duration-300",
        liked
          ? "cursor-default border-rose-400/30 bg-rose-500/10 text-rose-300"
          : "border-gold/30 bg-surface/60 text-ink hover:border-gold/60 hover:text-gold hover:shadow-gold-glow",
        className,
      )}
    >
      <Heart aria-hidden="true" className={heartClassName} />
      <span>{liked ? "Curtido" : "Curtir"}</span>
      <span
        className={cn(
          "text-xs font-semibold",
          liked ? "text-rose-200/80" : "text-gold/80",
        )}
      >
        {likes}
      </span>
    </button>
  );
}
