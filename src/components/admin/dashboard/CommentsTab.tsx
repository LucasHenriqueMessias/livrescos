"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Clock,
  EyeOff,
  Loader2,
  MessageCircle,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import {
  deleteComment,
  getAllPosts,
  getCommentsForModeration,
  setCommentApproval,
} from "@/lib/firestore-queries";
import { getFirebaseErrorMessage } from "@/lib/firebase-errors";
import {
  cn,
  formatDateTime,
  initials,
  instagramUrl,
  normalizeInstagramHandle,
} from "@/lib/utils";
import type { ModerationComment, Post } from "@/types";
import AdminErrorBanner from "@/components/admin/AdminErrorBanner";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import type { NotifyFn } from "@/components/admin/dashboard/AdminDashboard";

interface CommentsTabProps {
  notify: NotifyFn;
}

type CommentFilter = "pending" | "approved" | "all";

function CommentsSkeleton() {
  return (
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="glass-card animate-pulse space-y-3 p-5">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-surface/80" />
            <div className="h-3 w-40 rounded-full bg-surface/80" />
          </div>
          <div className="h-3 w-full rounded-full bg-surface/60" />
          <div className="h-3 w-2/3 rounded-full bg-surface/50" />
        </div>
      ))}
    </div>
  );
}

export default function CommentsTab({ notify }: CommentsTabProps) {
  const [comments, setComments] = useState<ModerationComment[] | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [filter, setFilter] = useState<CommentFilter>("pending");
  const [search, setSearch] = useState("");
  const [pendingActions, setPendingActions] = useState<Record<string, boolean>>({});
  const [deleteTarget, setDeleteTarget] = useState<ModerationComment | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    try {
      const [commentsData, postsData] = await Promise.all([
        getCommentsForModeration(),
        getAllPosts(),
      ]);
      setComments(commentsData);
      setPosts(postsData);
    } catch (error) {
      console.error("[livrescos] Falha ao carregar comentários.", error);
      setLoadError(
        getFirebaseErrorMessage(
          error,
          "Não foi possível carregar os comentários. Tente novamente.",
        ),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const postsById = useMemo(
    () => new Map(posts.map((post) => [post.id, post] as const)),
    [posts],
  );

  const counts = useMemo(() => {
    const list = comments ?? [];
    const approved = list.filter((comment) => comment.approved).length;

    return {
      all: list.length,
      approved,
      pending: list.length - approved,
    };
  }, [comments]);

  const filtered = useMemo(() => {
    const list = comments ?? [];
    const term = search.trim().toLowerCase();

    return list.filter((comment) => {
      if (filter === "pending" && comment.approved) {
        return false;
      }

      if (filter === "approved" && !comment.approved) {
        return false;
      }

      if (!term) {
        return true;
      }

      const postTitle = postsById.get(comment.postId)?.title ?? "";

      return [
        comment.authorName,
        comment.content,
        comment.authorInstagram ?? "",
        postTitle,
      ].some((value) => value.toLowerCase().includes(term));
    });
  }, [comments, filter, search, postsById]);

  async function handleModerate(comment: ModerationComment, approved: boolean) {
    const key = `${comment.postId}:${comment.id}`;

    if (pendingActions[key]) {
      return;
    }

    setPendingActions((current) => ({ ...current, [key]: true }));

    try {
      await setCommentApproval(comment.postId, comment.id, approved);
      setComments(
        (current) =>
          current?.map((item) =>
            item.postId === comment.postId && item.id === comment.id
              ? { ...item, approved }
              : item,
          ) ?? current,
      );
      notify(
        approved
          ? "Comentário aprovado e publicado no site."
          : "Comentário ocultado. Ele não aparece mais no site.",
        "success",
      );
    } catch (error) {
      console.error("[livrescos] Falha ao moderar comentário.", error);
      notify(
        getFirebaseErrorMessage(
          error,
          "Não foi possível atualizar o comentário. Tente novamente.",
        ),
        "error",
      );
    } finally {
      setPendingActions((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
    }
  }

  async function handleConfirmDelete() {
    const target = deleteTarget;

    if (!target || deleteBusy) {
      return;
    }

    setDeleteBusy(true);

    try {
      await deleteComment(target.postId, target.id);
      setComments(
        (current) =>
          current?.filter(
            (item) => !(item.postId === target.postId && item.id === target.id),
          ) ?? current,
      );
      notify("Comentário excluído.", "success");
      setDeleteTarget(null);
    } catch (error) {
      console.error("[livrescos] Falha ao excluir comentário.", error);
      notify(
        getFirebaseErrorMessage(
          error,
          "Não foi possível excluir o comentário. Tente novamente.",
        ),
        "error",
      );
    } finally {
      setDeleteBusy(false);
    }
  }

  if (loading && comments === null) {
    return <CommentsSkeleton />;
  }

  const filterOptions: Array<{
    value: CommentFilter;
    label: string;
    count: number;
  }> = [
    { value: "pending", label: "Pendentes", count: counts.pending },
    { value: "approved", label: "Aprovados", count: counts.approved },
    { value: "all", label: "Todos", count: counts.all },
  ];

  const targetPost = deleteTarget ? postsById.get(deleteTarget.postId) : undefined;

  return (
    <div>
      {loadError && (
        <AdminErrorBanner message={loadError} onRetry={() => void loadData()} />
      )}

      <div className="glass-card mb-5 p-4 sm:p-5">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {filterOptions.map((option) => {
              const active = filter === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setFilter(option.value)}
                  aria-pressed={active}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-medium transition",
                    active
                      ? "border-gold/40 bg-gold/15 text-gold"
                      : "border-gold/15 text-muted hover:border-gold/35 hover:text-cream",
                  )}
                >
                  {option.label}
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                      active ? "bg-gold/20 text-gold" : "bg-night/60 text-muted/80",
                    )}
                  >
                    {option.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1 xl:w-72">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted/70"
                aria-hidden="true"
              />
              <label htmlFor="comments-search" className="sr-only">
                Buscar comentários
              </label>
              <input
                id="comments-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Autor, comentário ou publicação…"
                className="field py-2.5 pl-9 text-xs"
              />
            </div>

            <button
              type="button"
              onClick={() => void loadData()}
              disabled={loading}
              aria-label="Atualizar comentários"
              title="Atualizar comentários"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold/20 text-muted transition hover:border-gold/50 hover:text-gold disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                className={cn("h-4 w-4", loading && "animate-spin")}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        <p className="mt-3.5 flex items-start gap-2 border-t border-gold/10 pt-3.5 text-[11px] leading-relaxed text-muted/80">
          <MessageCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold/60" aria-hidden="true" />
          Os comentários enviados pelo site ficam pendentes até a aprovação. Só
          os aprovados aparecem na página da publicação, e o contador do post é
          ajustado automaticamente.
        </p>
      </div>

      {comments === null ? (
        <CommentsSkeleton />
      ) : comments.length === 0 ? (
        <div className="glass-card flex flex-col items-center px-6 py-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-gold/25 bg-gold/10 text-gold">
            <MessageCircle className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-2xl text-cream">
            Nenhum comentário no blog ainda
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
            Quando os leitores comentarem nas publicações, os comentários
            chegam aqui para moderação antes de aparecer no site.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card flex flex-col items-center px-6 py-12 text-center">
          {filter === "pending" && !search.trim() ? (
            <>
              <span className="flex h-12 w-12 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-950/40 text-emerald-300">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 font-serif text-xl text-cream">
                Tudo em dia por aqui
              </h2>
              <p className="mt-2 max-w-sm text-sm text-muted">
                Nenhum comentário aguardando aprovação no momento.
              </p>
              {counts.approved > 0 && (
                <button
                  type="button"
                  onClick={() => setFilter("approved")}
                  className="btn-ghost mt-5 px-4 py-2 text-xs"
                >
                  Ver comentários aprovados
                </button>
              )}
            </>
          ) : (
            <>
              <Search className="h-6 w-6 text-gold/70" aria-hidden="true" />
              <h2 className="mt-4 font-serif text-xl text-cream">
                Nenhum comentário encontrado
              </h2>
              <p className="mt-2 max-w-sm text-sm text-muted">
                {search.trim()
                  ? "Tente outro termo de busca ou limpe os filtros."
                  : "Não há comentários nesta categoria por enquanto."}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setFilter("all");
                }}
                className="btn-ghost mt-5 px-4 py-2 text-xs"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Ver todos os comentários
              </button>
            </>
          )}
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.map((comment) => {
            const key = `${comment.postId}:${comment.id}`;
            const rowBusy = Boolean(pendingActions[key]);
            const post = postsById.get(comment.postId);
            const dateLabel = formatDateTime(comment.createdAt);

            return (
              <li
                key={key}
                className={cn(
                  "glass-card p-4 transition sm:p-5",
                  comment.approved ? "hover:border-gold/30" : "border-gold/25",
                )}
              >
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold/25 bg-gold/10 text-xs font-semibold text-gold"
                  >
                    {initials(comment.authorName) || "?"}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className="text-sm font-semibold text-cream">
                        {comment.authorName}
                      </p>

                      {comment.authorInstagram && (
                        <a
                          href={instagramUrl(comment.authorInstagram)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-gold/80 transition hover:text-gold"
                        >
                          @{normalizeInstagramHandle(comment.authorInstagram)}
                        </a>
                      )}

                      {dateLabel && (
                        <span className="text-[11px] text-muted/60">
                          · {dateLabel}
                        </span>
                      )}

                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]",
                          comment.approved
                            ? "border-emerald-400/30 bg-emerald-950/40 text-emerald-200"
                            : "border-gold/35 bg-gold/10 text-gold",
                        )}
                      >
                        {comment.approved ? (
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <Clock className="h-3 w-3" aria-hidden="true" />
                        )}
                        {comment.approved ? "Aprovado" : "Pendente"}
                      </span>
                    </div>

                    <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-ink/90">
                      {comment.content}
                    </p>

                    <div className="mt-3.5 flex flex-col gap-3 border-t border-gold/10 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
                      {post ? (
                        <Link
                          href={`/post/${post.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-w-0 items-center gap-1.5 text-[11px] text-muted transition hover:text-gold"
                        >
                          <span className="shrink-0 text-muted/60">Em:</span>
                          <span className="truncate font-medium text-gold/85">
                            {post.title}
                          </span>
                        </Link>
                      ) : (
                        <span className="text-[11px] text-muted/60">
                          Publicação não encontrada (pode ter sido excluída)
                        </span>
                      )}

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {comment.approved ? (
                          <button
                            type="button"
                            onClick={() => {
                              void handleModerate(comment, false);
                            }}
                            disabled={rowBusy}
                            className="inline-flex items-center gap-1.5 rounded-full border border-gold/25 px-3.5 py-1.5 text-[11px] font-medium text-muted transition hover:border-gold/50 hover:text-cream disabled:cursor-not-allowed disabled:opacity-55"
                          >
                            {rowBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            Ocultar do site
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              void handleModerate(comment, true);
                            }}
                            disabled={rowBusy}
                            className="inline-flex items-center gap-1.5 rounded-full bg-gold px-3.5 py-1.5 text-[11px] font-semibold text-night transition hover:bg-gold-soft disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {rowBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            Aprovar
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setDeleteTarget(comment)}
                          disabled={rowBusy}
                          className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/20 px-3.5 py-1.5 text-[11px] font-medium text-rose-200/80 transition hover:border-rose-400/50 hover:bg-rose-500/10 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Excluir
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Excluir comentário"
        tone="danger"
        confirmLabel="Excluir comentário"
        busyLabel="Excluindo…"
        busy={deleteBusy}
        onCancel={() => {
          if (!deleteBusy) {
            setDeleteTarget(null);
          }
        }}
        onConfirm={() => {
          void handleConfirmDelete();
        }}
        description={
          <div className="space-y-2">
            <p>
              Excluir o comentário de{" "}
              <span className="font-medium text-cream">
                {deleteTarget?.authorName}
              </span>
              {targetPost ? (
                <>
                  {" "}
                  em <span className="font-medium text-cream">“{targetPost.title}”</span>
                </>
              ) : null}
              ? Essa ação não pode ser desfeita.
            </p>
            {deleteTarget?.approved && (
              <p className="rounded-xl border border-gold/15 bg-night/40 px-3 py-2 text-xs text-muted">
                Como ele estava aprovado, o contador de comentários da
                publicação será reduzido em 1.
              </p>
            )}
          </div>
        }
      />
    </div>
  );
}
