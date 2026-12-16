"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Archive,
  CalendarCheck,
  Inbox,
  Lightbulb,
  Loader2,
  PenLine,
  RefreshCw,
  Search,
  Trash2,
  UserRound,
} from "lucide-react";
import {
  deleteBookSuggestion,
  getBookSuggestions,
  updateBookSuggestionStatus,
} from "@/lib/firestore-queries";
import { getFirebaseErrorMessage } from "@/lib/firebase-errors";
import { cn, formatDate } from "@/lib/utils";
import type { BookSuggestion, SuggestionStatus } from "@/types";
import AdminErrorBanner from "@/components/admin/AdminErrorBanner";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import type { NotifyFn } from "@/components/admin/dashboard/AdminDashboard";

interface SuggestionsTabProps {
  notify: NotifyFn;
}

type FilterValue = "all" | SuggestionStatus;

const STATUS_META: Record<
  SuggestionStatus,
  { label: string; badge: string; buttonActive: string; icon: typeof Inbox }
> = {
  unread: {
    label: "Não lida",
    badge: "border-gold/35 bg-gold/10 text-gold",
    buttonActive: "border-gold/45 bg-gold/15 text-gold",
    icon: Inbox,
  },
  planned: {
    label: "Planejada",
    badge: "border-sky-400/35 bg-sky-950/50 text-sky-200",
    buttonActive: "border-sky-400/45 bg-sky-950/60 text-sky-200",
    icon: CalendarCheck,
  },
  archived: {
    label: "Arquivada",
    badge: "border-slate-400/25 bg-slate-800/50 text-slate-300",
    buttonActive: "border-slate-400/35 bg-slate-800/70 text-slate-200",
    icon: Archive,
  },
};

const STATUS_ACTIONS: Array<{
  status: SuggestionStatus;
  label: string;
  icon: typeof Inbox;
}> = [
  { status: "unread", label: "Não lida", icon: Inbox },
  { status: "planned", label: "Planejar", icon: CalendarCheck },
  { status: "archived", label: "Arquivar", icon: Archive },
];

function buildEditorHref(suggestion: BookSuggestion): string {
  const params = new URLSearchParams({
    type: "review",
    bookTitle: suggestion.bookTitle,
  });

  if (suggestion.bookAuthor) {
    params.set("bookAuthor", suggestion.bookAuthor);
  }

  if (suggestion.genre) {
    params.set("bookGenre", suggestion.genre);
  }

  return `/admin/editor?${params.toString()}`;
}

function SuggestionsSkeleton() {
  return (
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="glass-card animate-pulse space-y-3 p-5">
          <div className="h-3 w-24 rounded-full bg-surface/80" />
          <div className="h-5 w-1/2 rounded-full bg-surface/80" />
          <div className="h-3 w-3/4 rounded-full bg-surface/60" />
          <div className="h-3 w-2/3 rounded-full bg-surface/50" />
        </div>
      ))}
    </div>
  );
}

export default function SuggestionsTab({ notify }: SuggestionsTabProps) {
  const [suggestions, setSuggestions] = useState<BookSuggestion[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [filter, setFilter] = useState<FilterValue>("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BookSuggestion | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    try {
      const data = await getBookSuggestions();
      setSuggestions(data);
    } catch (error) {
      console.error("[livrescos] Falha ao carregar indicações.", error);
      setLoadError(
        getFirebaseErrorMessage(
          error,
          "Não foi possível carregar as indicações dos leitores. Tente novamente.",
        ),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const counts = useMemo(() => {
    const list = suggestions ?? [];
    return {
      all: list.length,
      unread: list.filter((item) => item.status === "unread").length,
      planned: list.filter((item) => item.status === "planned").length,
      archived: list.filter((item) => item.status === "archived").length,
    };
  }, [suggestions]);

  const filtered = useMemo(() => {
    const list = suggestions ?? [];
    const term = search.trim().toLowerCase();

    return list.filter((suggestion) => {
      if (filter !== "all" && suggestion.status !== filter) {
        return false;
      }

      if (!term) {
        return true;
      }

      return [
        suggestion.bookTitle,
        suggestion.bookAuthor ?? "",
        suggestion.genre ?? "",
        suggestion.suggestedBy ?? "",
        suggestion.reason ?? "",
      ].some((value) => value.toLowerCase().includes(term));
    });
  }, [suggestions, filter, search]);

  async function handleStatusChange(
    suggestion: BookSuggestion,
    status: SuggestionStatus,
  ) {
    if (busyId || suggestion.status === status) {
      return;
    }

    setBusyId(suggestion.id);

    try {
      await updateBookSuggestionStatus(suggestion.id, status);
      setSuggestions(
        (current) =>
          current?.map((item) =>
            item.id === suggestion.id ? { ...item, status } : item,
          ) ?? current,
      );
      notify(
        `“${suggestion.bookTitle}” marcada como ${STATUS_META[status].label.toLowerCase()}.`,
        "success",
      );
    } catch (error) {
      console.error("[livrescos] Falha ao atualizar indicação.", error);
      notify(
        getFirebaseErrorMessage(
          error,
          "Não foi possível atualizar o status da indicação.",
        ),
        "error",
      );
    } finally {
      setBusyId(null);
    }
  }

  function handleUseInEditor(suggestion: BookSuggestion) {
    if (suggestion.status === "unread") {
      void updateBookSuggestionStatus(suggestion.id, "planned")
        .then(() => {
          setSuggestions(
            (current) =>
              current?.map((item) =>
                item.id === suggestion.id
                  ? { ...item, status: "planned" as const }
                  : item,
              ) ?? current,
          );
        })
        .catch((error: unknown) => {
          console.warn(
            "[livrescos] Não foi possível marcar a indicação como planejada.",
            error,
          );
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
      await deleteBookSuggestion(target.id);
      setSuggestions(
        (current) =>
          current?.filter((item) => item.id !== target.id) ?? current,
      );
      notify(`Indicação “${target.bookTitle}” excluída.`, "success");
      setDeleteTarget(null);
    } catch (error) {
      console.error("[livrescos] Falha ao excluir indicação.", error);
      notify(
        getFirebaseErrorMessage(
          error,
          "Não foi possível excluir a indicação. Tente novamente.",
        ),
        "error",
      );
    } finally {
      setDeleteBusy(false);
    }
  }

  if (loading && suggestions === null) {
    return <SuggestionsSkeleton />;
  }

  const filterOptions: Array<{ value: FilterValue; label: string; count: number }> = [
    { value: "all", label: "Todas", count: counts.all },
    { value: "unread", label: "Não lidas", count: counts.unread },
    { value: "planned", label: "Planejadas", count: counts.planned },
    { value: "archived", label: "Arquivadas", count: counts.archived },
  ];

  return (
    <div>
      {loadError && (
        <AdminErrorBanner message={loadError} onRetry={() => void loadData()} />
      )}

      <div className="glass-card mb-5 flex flex-col gap-4 p-4 sm:p-5">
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

        <div className="relative max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted/70"
            aria-hidden="true"
          />
          <label htmlFor="suggestions-search" className="sr-only">
            Buscar indicações
          </label>
          <input
            id="suggestions-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por livro, autor, gênero ou leitor…"
            className="field py-2.5 pl-9 text-xs"
          />
        </div>
      </div>

      {suggestions === null ? (
        <SuggestionsSkeleton />
      ) : suggestions.length === 0 ? (
        <div className="glass-card flex flex-col items-center px-6 py-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-gold/25 bg-gold/10 text-gold">
            <Lightbulb className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-2xl text-cream">
            Nenhuma indicação por enquanto
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
            Quando os leitores enviarem sugestões de livros pelo site, elas
            aparecerão aqui para você acompanhar.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card flex flex-col items-center px-6 py-12 text-center">
          <Search className="h-6 w-6 text-gold/70" aria-hidden="true" />
          <h2 className="mt-4 font-serif text-xl text-cream">
            Nenhuma indicação encontrada
          </h2>
          <p className="mt-2 max-w-sm text-sm text-muted">
            Ajuste a busca ou escolha outro filtro de status.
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
            Limpar busca e filtros
          </button>
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.map((suggestion) => {
            const meta = STATUS_META[suggestion.status] ?? STATUS_META.unread;
            const StatusIcon = meta.icon;
            const dateLabel = formatDate(suggestion.createdAt, {
              day: "2-digit",
              month: "short",
              year: "numeric",
            });
            const isBusy = busyId === suggestion.id;

            return (
              <li
                key={suggestion.id}
                className="glass-card p-4 transition hover:border-gold/30 sm:p-5"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]",
                          meta.badge,
                        )}
                      >
                        <StatusIcon className="h-3 w-3" aria-hidden="true" />
                        {meta.label}
                      </span>
                      {dateLabel && (
                        <span className="text-[11px] text-muted/70">
                          {dateLabel}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2 font-serif text-xl leading-snug text-cream">
                      {suggestion.bookTitle}
                    </h3>

                    {suggestion.bookAuthor && (
                      <p className="mt-0.5 text-sm text-muted">
                        por{" "}
                        <span className="text-gold/85">
                          {suggestion.bookAuthor}
                        </span>
                      </p>
                    )}

                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {suggestion.genre && (
                        <span className="chip px-2.5 py-0.5 text-[10px]">
                          {suggestion.genre}
                        </span>
                      )}
                      {suggestion.suggestedBy && (
                        <span className="chip px-2.5 py-0.5 text-[10px]">
                          <UserRound className="h-3 w-3 text-gold/60" aria-hidden="true" />
                          Indicado por {suggestion.suggestedBy}
                        </span>
                      )}
                    </div>

                    {suggestion.reason && (
                      <blockquote className="mt-3 rounded-r-xl border-l-2 border-gold/40 bg-night/40 px-3.5 py-2.5 text-xs italic leading-relaxed text-muted">
                        “{suggestion.reason}”
                      </blockquote>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-col gap-2.5 border-t border-gold/10 pt-3 lg:w-56 lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0">
                    <div>
                      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted/60">
                        Status
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {STATUS_ACTIONS.map((action) => {
                          const ActionIcon = action.icon;
                          const active = suggestion.status === action.status;

                          return (
                            <button
                              key={action.status}
                              type="button"
                              onClick={() => {
                                void handleStatusChange(suggestion, action.status);
                              }}
                              disabled={busyId !== null}
                              aria-pressed={active}
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-medium transition disabled:cursor-not-allowed disabled:opacity-60",
                                active
                                  ? STATUS_META[action.status].buttonActive
                                  : "border-gold/15 text-muted hover:border-gold/35 hover:text-cream",
                              )}
                            >
                              {isBusy && active ? (
                                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                              ) : (
                                <ActionIcon className="h-3 w-3" aria-hidden="true" />
                              )}
                              {action.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={buildEditorHref(suggestion)}
                        onClick={() => handleUseInEditor(suggestion)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-gold px-3.5 py-1.5 text-[11px] font-semibold text-night transition hover:bg-gold-soft"
                      >
                        <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                        Usar no editor
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(suggestion)}
                        aria-label={`Excluir indicação de ${suggestion.bookTitle}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-rose-400/20 text-rose-200/80 transition hover:border-rose-400/50 hover:bg-rose-500/10 hover:text-rose-200"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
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
        title="Excluir indicação"
        tone="danger"
        confirmLabel="Excluir indicação"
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
            Tem certeza de que deseja excluir a indicação de{" "}
            <span className="font-medium text-cream">
              “{deleteTarget?.bookTitle}”
            </span>
            ? Essa ação não pode ser desfeita.
          </p>
        }
      />
    </div>
  );
}
