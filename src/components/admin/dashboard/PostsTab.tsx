"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookMarked,
  CalendarDays,
  EyeOff,
  Globe2,
  Heart,
  Loader2,
  MessageCircle,
  PenLine,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  deletePost,
  getAllPosts,
  getGenres,
  updatePost,
} from "@/lib/firestore-queries";
import { getFirebaseErrorMessage } from "@/lib/firebase-errors";
import { deleteCoverByUrl } from "@/lib/storage";
import { cn, formatDate } from "@/lib/utils";
import type { Genre, Post } from "@/types";
import AdminErrorBanner from "@/components/admin/AdminErrorBanner";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import CoverImage from "@/components/ui/CoverImage";
import type { NotifyFn } from "@/components/admin/dashboard/AdminDashboard";

interface PostsTabProps {
  notify: NotifyFn;
}

type TypeFilter = "all" | "review" | "diary";
type StatusFilter = "all" | "published" | "draft";

const selectClass =
  "field w-auto cursor-pointer appearance-none py-2.5 pr-8 text-xs font-medium";

function PostListSkeleton() {
  return (
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: 3 }, (_, index) => (
        <div
          key={index}
          className="glass-card flex animate-pulse items-center gap-4 p-4"
        >
          <div className="h-20 w-16 shrink-0 rounded-xl bg-surface/80" />
          <div className="flex-1 space-y-2.5">
            <div className="h-4 w-2/3 rounded-full bg-surface/80" />
            <div className="h-3 w-1/2 rounded-full bg-surface/60" />
            <div className="h-3 w-1/3 rounded-full bg-surface/50" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function PostsTab({ notify }: PostsTabProps) {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Post | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    try {
      const [postsData, genresData] = await Promise.all([
        getAllPosts(),
        getGenres(),
      ]);
      setPosts(postsData);
      setGenres(genresData);
    } catch (error) {
      console.error("[livrescos] Falha ao carregar publicações.", error);
      setLoadError(
        getFirebaseErrorMessage(
          error,
          "Não foi possível carregar as publicações. Tente novamente.",
        ),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const genreNamesById = useMemo(
    () => new Map(genres.map((genre) => [genre.id, genre.name] as const)),
    [genres],
  );

  const counts = useMemo(() => {
    const list = posts ?? [];
    return {
      total: list.length,
      published: list.filter((post) => post.published).length,
      drafts: list.filter((post) => !post.published).length,
    };
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const list = posts ?? [];
    const term = search.trim().toLowerCase();

    return list.filter((post) => {
      if (typeFilter !== "all" && post.type !== typeFilter) {
        return false;
      }

      if (statusFilter === "published" && !post.published) {
        return false;
      }

      if (statusFilter === "draft" && post.published) {
        return false;
      }

      if (!term) {
        return true;
      }

      return [
        post.title,
        post.bookTitle ?? "",
        post.slug,
        post.excerpt,
      ].some((value) => value.toLowerCase().includes(term));
    });
  }, [posts, search, typeFilter, statusFilter]);

  const hasFilters =
    search.trim().length > 0 || typeFilter !== "all" || statusFilter !== "all";

  async function handleTogglePublished(post: Post) {
    if (busyId) {
      return;
    }

    setBusyId(post.id);
    const nextPublished = !post.published;

    try {
      await updatePost(post.id, { published: nextPublished });
      setPosts(
        (current) =>
          current?.map((item) =>
            item.id === post.id
              ? { ...item, published: nextPublished }
              : item,
          ) ?? current,
      );
      notify(
        nextPublished
          ? `“${post.title}” está publicada no site.`
          : `“${post.title}” voltou para os rascunhos.`,
        "success",
      );
    } catch (error) {
      console.error("[livrescos] Falha ao alterar status da publicação.", error);
      notify(
        getFirebaseErrorMessage(
          error,
          "Não foi possível atualizar o status da publicação.",
        ),
        "error",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDelete() {
    const target = deleteTarget;

    if (!target || deleteBusy) {
      return;
    }

    setDeleteBusy(true);

    try {
      await deletePost(target.id);
      setPosts(
        (current) => current?.filter((item) => item.id !== target.id) ?? current,
      );
      void deleteCoverByUrl(target.coverImageUrl);
      notify(`“${target.title}” foi excluída.`, "success");
      setDeleteTarget(null);
    } catch (error) {
      console.error("[livrescos] Falha ao excluir publicação.", error);
      notify(
        getFirebaseErrorMessage(
          error,
          "Não foi possível excluir a publicação. Tente novamente.",
        ),
        "error",
      );
    } finally {
      setDeleteBusy(false);
    }
  }

  if (loading && posts === null) {
    return <PostListSkeleton />;
  }

  return (
    <div>
      {loadError && <AdminErrorBanner message={loadError} onRetry={() => void loadData()} />}

      <div className="glass-card mb-5 p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted">
            <span className="chip border-gold/25 text-cream">
              {counts.total} {counts.total === 1 ? "publicação" : "publicações"}
            </span>
            <span className="chip">{counts.published} publicadas</span>
            <span className="chip">{counts.drafts} rascunhos</span>
          </div>

          <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto] lg:w-auto">
            <div className="relative sm:min-w-[220px]">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted/70"
                aria-hidden="true"
              />
              <label htmlFor="posts-search" className="sr-only">
                Buscar publicações
              </label>
              <input
                id="posts-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar por título, livro ou slug…"
                className="field py-2.5 pl-9 text-xs"
              />
            </div>

            <label htmlFor="posts-type-filter" className="sr-only">
              Filtrar por tipo
            </label>
            <select
              id="posts-type-filter"
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value as TypeFilter)}
              className={selectClass}
            >
              <option value="all">Todos os tipos</option>
              <option value="review">Resenhas</option>
              <option value="diary">Diário</option>
            </select>

            <label htmlFor="posts-status-filter" className="sr-only">
              Filtrar por status
            </label>
            <select
              id="posts-status-filter"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as StatusFilter)
              }
              className={selectClass}
            >
              <option value="all">Todos os status</option>
              <option value="published">Publicadas</option>
              <option value="draft">Rascunhos</option>
            </select>
          </div>
        </div>
      </div>

      {posts === null ? (
        <PostListSkeleton />
      ) : posts.length === 0 ? (
        <div className="glass-card flex flex-col items-center px-6 py-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-gold/25 bg-gold/10 text-gold">
            <BookMarked className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-2xl text-cream">
            Nenhuma publicação ainda
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
            Comece escrevendo a primeira resenha ou entrada do diário. Você pode
            salvar como rascunho e publicar quando quiser.
          </p>
          <Link href="/admin/editor?type=review" className="btn-gold mt-6 px-5 py-2.5 text-xs">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Criar primeira publicação
          </Link>
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="glass-card flex flex-col items-center px-6 py-12 text-center">
          <Search className="h-6 w-6 text-gold/70" aria-hidden="true" />
          <h2 className="mt-4 font-serif text-xl text-cream">
            Nada encontrado com esses filtros
          </h2>
          <p className="mt-2 max-w-sm text-sm text-muted">
            Tente outro termo de busca ou limpe os filtros para ver todas as
            publicações.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setTypeFilter("all");
              setStatusFilter("all");
            }}
            className="btn-ghost mt-5 px-4 py-2 text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Limpar filtros
          </button>
        </div>
      ) : (
        <ul className="space-y-3">
          {filteredPosts.map((post) => {
            const isReview = post.type === "review";
            const genreNames = (post.genreIds ?? [])
              .map((genreId) => genreNamesById.get(genreId))
              .filter((name): name is string => Boolean(name));
            const dateLabel = formatDate(post.createdAt, {
              day: "2-digit",
              month: "short",
              year: "numeric",
            });
            const isBusy = busyId === post.id;

            return (
              <li
                key={post.id}
                className="glass-card overflow-hidden p-4 transition hover:border-gold/30 sm:p-5"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                  <Link
                    href={`/admin/editor?id=${post.id}`}
                    aria-label={`Editar: ${post.title}`}
                    className="relative h-24 w-full shrink-0 overflow-hidden rounded-xl border border-gold/20 bg-night sm:w-36"
                  >
                    <CoverImage
                      src={post.coverImageUrl}
                      alt={`Capa de ${post.bookTitle ?? post.title}`}
                      sizes="144px"
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]",
                          isReview
                            ? "border-gold/30 bg-gold/10 text-gold"
                            : "border-indigo-400/30 bg-indigo-950/60 text-cream",
                        )}
                      >
                        {isReview ? (
                          <BookMarked className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <Sparkles className="h-3 w-3 text-gold" aria-hidden="true" />
                        )}
                        {isReview ? "Resenha" : "Diário"}
                      </span>

                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]",
                          post.published
                            ? "border-emerald-400/30 bg-emerald-950/40 text-emerald-200"
                            : "border-slate-400/25 bg-slate-800/50 text-slate-300",
                        )}
                      >
                        {post.published ? (
                          <Globe2 className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <EyeOff className="h-3 w-3" aria-hidden="true" />
                        )}
                        {post.published ? "Publicada" : "Rascunho"}
                      </span>

                      {isReview && post.isPartnership && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-gold px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-night">
                          Parceria
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2 truncate font-serif text-lg text-cream">
                      <Link
                        href={`/admin/editor?id=${post.id}`}
                        className="transition hover:text-gold"
                      >
                        {post.title}
                      </Link>
                    </h3>

                    <p className="mt-1 text-xs text-muted">
                      {isReview && post.bookAuthor ? `${post.bookAuthor} · ` : ""}
                      <span className="text-muted/70">/post/{post.slug}</span>
                    </p>

                    {genreNames.length > 0 && (
                      <ul className="mt-2 flex flex-wrap gap-1.5">
                        {genreNames.map((name) => (
                          <li key={name} className="chip px-2.5 py-0.5 text-[10px]">
                            {name}
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
                      {dateLabel && (
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="h-3 w-3 text-gold/60" aria-hidden="true" />
                          {dateLabel}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Heart className="h-3 w-3 text-gold/60" aria-hidden="true" />
                        {post.likesCount ?? 0}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageCircle className="h-3 w-3 text-gold/60" aria-hidden="true" />
                        {post.commentsCount ?? 0}
                      </span>
                      {typeof post.rating === "number" && post.rating > 0 && (
                        <span className="text-gold">
                          {post.rating.toFixed(1).replace(".", ",")} / 5
                        </span>
                      )}
                      {!isReview && typeof post.readingProgress === "number" && (
                        <span>{Math.round(post.readingProgress)}% lido</span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-gold/10 pt-3 lg:flex-col lg:items-stretch lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0">
                    <Link
                      href={`/admin/editor?id=${post.id}`}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full border border-gold/30 px-3.5 py-1.5 text-[11px] font-medium text-gold transition hover:border-gold/60 hover:bg-gold/10"
                    >
                      <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                      Editar
                    </Link>

                    <button
                      type="button"
                      onClick={() => {
                        void handleTogglePublished(post);
                      }}
                      disabled={busyId !== null}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full border border-gold/20 px-3.5 py-1.5 text-[11px] font-medium text-muted transition hover:border-gold/50 hover:text-cream disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : post.published ? (
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {post.published ? "Despublicar" : "Publicar"}
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(post)}
                      disabled={busyId !== null}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full border border-rose-400/20 px-3.5 py-1.5 text-[11px] font-medium text-rose-200/80 transition hover:border-rose-400/50 hover:bg-rose-500/10 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Excluir
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {hasFilters && posts && posts.length > 0 && (
        <p className="mt-4 text-center text-[11px] text-muted/70">
          Mostrando {filteredPosts.length} de {posts.length}{" "}
          {posts.length === 1 ? "publicação" : "publicações"}.
        </p>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Excluir publicação"
        tone="danger"
        confirmLabel="Excluir publicação"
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
          <p>
            Tem certeza de que deseja excluir{" "}
            <span className="font-medium text-cream">
              “{deleteTarget?.title}”
            </span>
            ? Os comentários vinculados também serão removidos e essa ação não
            pode ser desfeita.
          </p>
        }
      />
    </div>
  );
}
