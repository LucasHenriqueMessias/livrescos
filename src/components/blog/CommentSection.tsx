"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Instagram,
  MessageCircle,
  Send,
  User,
} from "lucide-react";
import type { CommentView } from "@/types";
import { addComment } from "@/lib/firestore-queries";
import { cn, initials, instagramUrl } from "@/lib/utils";

interface CommentSectionProps {
  postId: string;
  initialComments: CommentView[];
}

export default function CommentSection({
  postId,
  initialComments,
}: CommentSectionProps) {
  const [comments, setComments] = useState<CommentView[]>(initialComments);
  const [authorName, setAuthorName] = useState("");
  const [authorInstagram, setAuthorInstagram] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    setComments(initialComments);
  }, [initialComments]);

  useEffect(() => {
    if (!success) {
      return;
    }

    const timeout = window.setTimeout(() => setSuccess(false), 5000);
    return () => window.clearTimeout(timeout);
  }, [success]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const name = authorName.trim();
    const instagram = authorInstagram.trim();
    const message = content.trim();

    if (name.length < 2) {
      setError("Informe seu nome com pelo menos 2 caracteres.");
      return;
    }

    if (message.length < 3) {
      setError("Escreva um comentário com pelo menos 3 caracteres.");
      return;
    }

    setSubmitting(true);

    try {
      await addComment(postId, {
        authorName: name,
        authorInstagram: instagram.length > 0 ? instagram : undefined,
        content: message,
      });

      setAuthorName("");
      setAuthorInstagram("");
      setContent("");
      setSuccess(true);
    } catch (submitError) {
      console.error("[livrescos] Não foi possível enviar o comentário.", submitError);
      setError(
        "Não foi possível enviar seu comentário agora. Tente novamente em instantes.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby="comentarios"
      className="border-t border-gold/15 pt-10"
    >
      <div className="flex items-center gap-2">
        <MessageCircle className="h-5 w-5 text-gold" aria-hidden="true" />
        <h2 id="comentarios" className="font-serif text-2xl text-cream">
          Comentários
          <span className="ml-2 text-sm font-sans font-normal text-muted">
            ({comments.length})
          </span>
        </h2>
      </div>

      <p className="mt-2 text-sm text-muted">
        Compartilhe o que você achou — seu comentário aparece no site depois de
        aprovado pela autora.
      </p>

      <form
        onSubmit={handleSubmit}
        className="glass-card mt-6 space-y-4 p-5 sm:p-6"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="comment-name"
              className="mb-1.5 block text-xs font-medium text-muted"
            >
              Seu nome <span className="text-gold">*</span>
            </label>
            <div className="relative">
              <User
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted/70"
              />
              <input
                id="comment-name"
                type="text"
                required
                maxLength={60}
                autoComplete="name"
                value={authorName}
                onChange={(event) => setAuthorName(event.target.value)}
                placeholder="Como quer ser chamado?"
                className="field pl-10"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="comment-instagram"
              className="mb-1.5 block text-xs font-medium text-muted"
            >
              Instagram{" "}
              <span className="font-normal text-muted/60">(opcional)</span>
            </label>
            <div className="relative">
              <Instagram
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted/70"
              />
              <input
                id="comment-instagram"
                type="text"
                maxLength={40}
                autoComplete="off"
                value={authorInstagram}
                onChange={(event) => setAuthorInstagram(event.target.value)}
                placeholder="@seu.usuario"
                className="field pl-10"
              />
            </div>
          </div>
        </div>

        <div>
          <label
            htmlFor="comment-content"
            className="mb-1.5 block text-xs font-medium text-muted"
          >
            Seu comentário <span className="text-gold">*</span>
          </label>
          <textarea
            id="comment-content"
            required
            rows={4}
            maxLength={1200}
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="O que você achou desta leitura?"
            className="field resize-y"
          />
          <div className="mt-1 text-right text-[11px] text-muted/70">
            {content.length}/1200
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-rose-400/30 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
          >
            {error}
          </p>
        )}

        {success && (
          <p
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-200"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Comentário enviado! Ele aparece aqui depois de aprovado. Obrigada
            por participar!
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="btn-gold w-full disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          {submitting ? "Publicando…" : "Publicar comentário"}
        </button>
      </form>

      <div className="mt-8 space-y-4">
        {comments.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-gold/15 bg-night/30 px-5 py-8 text-center text-sm text-muted">
            Nenhum comentário ainda. Seja a primeira pessoa a comentar.
          </p>
        ) : (
          comments.map((comment) => {
            const handle = comment.authorInstagram?.trim();
            const displayHandle = handle?.replace(/^@/, "");

            return (
              <article
                key={comment.id}
                className="rounded-2xl border border-gold/10 bg-surface/45 p-5 backdrop-blur-sm"
              >
                <header className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/25 bg-gold/10 font-serif text-sm font-semibold text-gold"
                    >
                      {initials(comment.authorName)}
                    </span>

                    <div>
                      <p className="font-serif text-sm font-semibold text-cream">
                        {comment.authorName}
                      </p>
                      <p className="text-[11px] text-muted">
                        {comment.createdAtLabel}
                      </p>
                    </div>
                  </div>

                  {displayHandle && (
                    <a
                      href={instagramUrl(displayHandle)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        "inline-flex items-center gap-1 text-xs text-muted transition hover:text-gold",
                      )}
                    >
                      <Instagram className="h-3.5 w-3.5" aria-hidden="true" />@
                      {displayHandle}
                    </a>
                  )}
                </header>

                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink/90">
                  {comment.content}
                </p>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
