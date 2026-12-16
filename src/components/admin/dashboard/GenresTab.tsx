"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  Hash,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import {
  createGenre,
  deleteGenre,
  getAllPosts,
  getGenres,
  isGenreSlugTaken,
  updateGenre,
} from "@/lib/firestore-queries";
import { getFirebaseErrorMessage } from "@/lib/firebase-errors";
import { isValidSlug, slugify } from "@/lib/utils";
import type { Genre, Post } from "@/types";
import AdminErrorBanner from "@/components/admin/AdminErrorBanner";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import type { NotifyFn } from "@/components/admin/dashboard/AdminDashboard";

interface GenresTabProps {
  notify: NotifyFn;
}

interface GenreValidation {
  name: string;
  slug: string;
  error: string;
}

function validateGenre(
  rawName: string,
  rawSlug: string,
  current: Genre[],
  excludeId?: string,
): GenreValidation {
  const name = rawName.trim().replace(/\s+/g, " ");
  const slug = slugify(rawSlug || rawName);

  if (name.length < 2) {
    return { name, slug, error: "Informe um nome com pelo menos 2 caracteres." };
  }

  if (name.length > 40) {
    return { name, slug, error: "O nome do gênero deve ter no máximo 40 caracteres." };
  }

  if (!slug || !isValidSlug(slug)) {
    return {
      name,
      slug,
      error: "Não foi possível gerar um slug válido. Use letras e números.",
    };
  }

  const duplicated = current.some(
    (genre) => genre.slug === slug && genre.id !== excludeId,
  );

  if (duplicated) {
    return { name, slug, error: "Já existe um gênero com este slug." };
  }

  return { name, slug, error: "" };
}

function GenresSkeleton() {
  return (
    <div className="grid gap-5 lg:grid-cols-[340px_1fr]" aria-hidden="true">
      <div className="glass-card h-72 animate-pulse" />
      <div className="glass-card h-72 animate-pulse" />
    </div>
  );
}

export default function GenresTab({ notify }: GenresTabProps) {
  const [genres, setGenres] = useState<Genre[] | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newSlugTouched, setNewSlugTouched] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [editSlugTouched, setEditSlugTouched] = useState(true);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<Genre | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    try {
      const [genresData, postsData] = await Promise.all([
        getGenres(),
        getAllPosts(),
      ]);
      setGenres(genresData);
      setPosts(postsData);
    } catch (error) {
      console.error("[livrescos] Falha ao carregar gêneros.", error);
      setLoadError(
        getFirebaseErrorMessage(
          error,
          "Não foi possível carregar os gêneros. Tente novamente.",
        ),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const usageByGenre = useMemo(() => {
    const counts = new Map<string, number>();

    for (const post of posts) {
      for (const genreId of post.genreIds ?? []) {
        counts.set(genreId, (counts.get(genreId) ?? 0) + 1);
      }
    }

    return counts;
  }, [posts]);

  const newSlugPreview = slugify(newSlug || newName);
  const editSlugPreview = slugify(editSlug || editName);

  function handleNewNameChange(value: string) {
    setNewName(value);

    if (!newSlugTouched) {
      setNewSlug(slugify(value));
    }

    if (createError) {
      setCreateError("");
    }
  }

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (creating || genres === null) {
      return;
    }

    setCreateError("");

    const validation = validateGenre(newName, newSlug || newName, genres);

    if (validation.error) {
      setCreateError(validation.error);
      return;
    }

    setCreating(true);

    try {
      const taken = await isGenreSlugTaken(validation.slug);

      if (taken) {
        setCreateError("Já existe um gênero com este slug.");
        return;
      }

      const createdId = await createGenre({
        name: validation.name,
        slug: validation.slug,
      });

      const created: Genre = {
        id: createdId,
        name: validation.name,
        slug: validation.slug,
      };

      setGenres((current) =>
        [...(current ?? []), created].sort((a, b) =>
          a.name.localeCompare(b.name, "pt-BR"),
        ),
      );
      setNewName("");
      setNewSlug("");
      setNewSlugTouched(false);
      notify(`Gênero “${validation.name}” criado com sucesso.`, "success");
    } catch (error) {
      console.error("[livrescos] Falha ao criar gênero.", error);
      setCreateError(
        getFirebaseErrorMessage(
          error,
          "Não foi possível criar o gênero. Tente novamente.",
        ),
      );
    } finally {
      setCreating(false);
    }
  }

  function startEdit(genre: Genre) {
    if (savingEdit) {
      return;
    }

    setEditingId(genre.id);
    setEditName(genre.name);
    setEditSlug(genre.slug);
    setEditSlugTouched(true);
    setEditError("");
  }

  function cancelEdit() {
    if (savingEdit) {
      return;
    }

    setEditingId(null);
    setEditError("");
  }

  async function handleSaveEdit(genre: Genre) {
    if (savingEdit || genres === null) {
      return;
    }

    setEditError("");

    const validation = validateGenre(
      editName,
      editSlug || editName,
      genres,
      genre.id,
    );

    if (validation.error) {
      setEditError(validation.error);
      return;
    }

    setSavingEdit(true);

    try {
      const taken = await isGenreSlugTaken(validation.slug, genre.id);

      if (taken) {
        setEditError("Já existe um gênero com este slug.");
        return;
      }

      await updateGenre(genre.id, {
        name: validation.name,
        slug: validation.slug,
      });

      setGenres((current) =>
        (current ?? [])
          .map((item) =>
            item.id === genre.id
              ? { ...item, name: validation.name, slug: validation.slug }
              : item,
          )
          .sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
      );
      setEditingId(null);
      setEditError("");
      notify(`Gênero “${validation.name}” atualizado.`, "success");
    } catch (error) {
      console.error("[livrescos] Falha ao atualizar gênero.", error);
      setEditError(
        getFirebaseErrorMessage(
          error,
          "Não foi possível atualizar o gênero. Tente novamente.",
        ),
      );
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleConfirmDelete() {
    const target = deleteTarget;

    if (!target || deleteBusy) {
      return;
    }

    setDeleteBusy(true);

    try {
      await deleteGenre(target.id);
      setGenres(
        (current) =>
          current?.filter((genre) => genre.id !== target.id) ?? current,
      );
      if (editingId === target.id) {
        setEditingId(null);
      }
      notify(`Gênero “${target.name}” excluído.`, "success");
      setDeleteTarget(null);
    } catch (error) {
      console.error("[livrescos] Falha ao excluir gênero.", error);
      notify(
        getFirebaseErrorMessage(
          error,
          "Não foi possível excluir o gênero. Tente novamente.",
        ),
        "error",
      );
    } finally {
      setDeleteBusy(false);
    }
  }

  if (loading && genres === null) {
    return <GenresSkeleton />;
  }

  const deleteUsage = deleteTarget ? usageByGenre.get(deleteTarget.id) ?? 0 : 0;

  return (
    <div>
      {loadError && (
        <AdminErrorBanner message={loadError} onRetry={() => void loadData()} />
      )}

      <div className="grid gap-5 lg:grid-cols-[340px_1fr] lg:items-start">
        <form
          onSubmit={handleCreate}
          noValidate
          className="glass-card p-5 sm:p-6 lg:sticky lg:top-6"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/25 bg-gold/10 text-gold">
              <Tag className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-serif text-xl leading-tight text-cream">
                Novo gênero
              </h2>
              <p className="text-[11px] text-muted">
                Aparece nos filtros e no cadastro de resenhas.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="genre-new-name"
                className="block text-xs font-medium text-muted"
              >
                Nome do gênero
              </label>
              <input
                id="genre-new-name"
                type="text"
                value={newName}
                maxLength={40}
                disabled={creating}
                onChange={(event) => handleNewNameChange(event.target.value)}
                placeholder="Ex.: Fantasia épica"
                className="field mt-1.5"
              />
            </div>

            <div>
              <label
                htmlFor="genre-new-slug"
                className="block text-xs font-medium text-muted"
              >
                Slug (endereço na URL)
              </label>
              <div className="relative mt-1.5">
                <Hash
                  className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gold/60"
                  aria-hidden="true"
                />
                <input
                  id="genre-new-slug"
                  type="text"
                  value={newSlug}
                  disabled={creating}
                  onChange={(event) => {
                    setNewSlugTouched(true);
                    setNewSlug(event.target.value);
                    if (createError) {
                      setCreateError("");
                    }
                  }}
                  placeholder="fantasia-epica"
                  className="field pl-9 font-mono text-xs"
                />
              </div>
              <p className="mt-1.5 break-all text-[11px] text-muted/70">
                Endereço:{" "}
                <span className="font-mono text-gold/80">
                  /generos/{newSlugPreview || "…"}
                </span>
              </p>
              {(newName || newSlug) && (
                <button
                  type="button"
                  onClick={() => {
                    setNewSlug(slugify(newName));
                    setNewSlugTouched(false);
                  }}
                  disabled={creating || !newName.trim()}
                  className="mt-1 text-[11px] font-medium text-gold/80 transition hover:text-gold disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Gerar slug a partir do nome
                </button>
              )}
            </div>

            {createError && (
              <p
                role="alert"
                className="rounded-xl border border-rose-400/30 bg-rose-950/35 px-3.5 py-2.5 text-xs leading-relaxed text-rose-200"
              >
                {createError}
              </p>
            )}

            <button
              type="submit"
              disabled={creating}
              aria-busy={creating}
              className="btn-gold w-full py-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-60"
            >
              {creating ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Plus className="h-4 w-4" aria-hidden="true" />
              )}
              {creating ? "Criando…" : "Adicionar gênero"}
            </button>
          </div>
        </form>

        <section className="glass-card p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl text-cream">
                Gêneros cadastrados
              </h2>
              <p className="mt-0.5 text-[11px] text-muted">
                Alterar o nome ou o slug não quebra os vínculos com as
                publicações.
              </p>
            </div>
            <span className="chip border-gold/25 text-cream">
              {genres?.length ?? 0}{" "}
              {(genres?.length ?? 0) === 1 ? "gênero" : "gêneros"}
            </span>
          </div>

          {genres === null ? (
            <div className="mt-4 space-y-3" aria-hidden="true">
              {Array.from({ length: 3 }, (_, index) => (
                <div
                  key={index}
                  className="h-14 animate-pulse rounded-xl bg-surface/70"
                />
              ))}
            </div>
          ) : genres.length === 0 ? (
            <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-gold/20 px-4 py-10 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full border border-gold/25 bg-gold/10 text-gold">
                <Tag className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-serif text-lg text-cream">
                Nenhum gênero cadastrado
              </h3>
              <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-muted">
                Use o formulário ao lado para criar os primeiros gêneros
                literários do blog.
              </p>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-gold/10">
              {genres.map((genre) => {
                const isEditing = editingId === genre.id;
                const usage = usageByGenre.get(genre.id) ?? 0;

                if (isEditing) {
                  return (
                    <li key={genre.id} className="py-4">
                      <div className="rounded-2xl border border-gold/25 bg-night/50 p-4">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor={`genre-edit-name-${genre.id}`}
                              className="block text-[11px] font-medium text-muted"
                            >
                              Nome
                            </label>
                            <input
                              id={`genre-edit-name-${genre.id}`}
                              type="text"
                              value={editName}
                              maxLength={40}
                              disabled={savingEdit}
                              onChange={(event) => {
                                setEditName(event.target.value);
                                if (!editSlugTouched) {
                                  setEditSlug(slugify(event.target.value));
                                }
                                if (editError) {
                                  setEditError("");
                                }
                              }}
                              className="field mt-1 py-2.5 text-xs"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor={`genre-edit-slug-${genre.id}`}
                              className="block text-[11px] font-medium text-muted"
                            >
                              Slug
                            </label>
                            <input
                              id={`genre-edit-slug-${genre.id}`}
                              type="text"
                              value={editSlug}
                              disabled={savingEdit}
                              onChange={(event) => {
                                setEditSlugTouched(true);
                                setEditSlug(event.target.value);
                                if (editError) {
                                  setEditError("");
                                }
                              }}
                              className="field mt-1 py-2.5 font-mono text-xs"
                            />
                          </div>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                          <p className="break-all text-[11px] text-muted/70">
                            Endereço:{" "}
                            <span className="font-mono text-gold/80">
                              /generos/{editSlugPreview || "…"}
                            </span>
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setEditSlug(slugify(editName));
                              setEditSlugTouched(false);
                            }}
                            disabled={savingEdit || !editName.trim()}
                            className="text-[11px] font-medium text-gold/80 transition hover:text-gold disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Gerar slug pelo nome
                          </button>
                        </div>

                        {editError && (
                          <p
                            role="alert"
                            className="mt-3 rounded-xl border border-rose-400/30 bg-rose-950/35 px-3.5 py-2.5 text-xs leading-relaxed text-rose-200"
                          >
                            {editError}
                          </p>
                        )}

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              void handleSaveEdit(genre);
                            }}
                            disabled={savingEdit}
                            className="inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-1.5 text-[11px] font-semibold text-night transition hover:bg-gold-soft disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {savingEdit ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            {savingEdit ? "Salvando…" : "Salvar alterações"}
                          </button>
                          <button
                            type="button"
                            onClick={cancelEdit}
                            disabled={savingEdit}
                            className="inline-flex items-center gap-1.5 rounded-full border border-gold/20 px-3.5 py-1.5 text-[11px] font-medium text-muted transition hover:border-gold/50 hover:text-cream disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                            Cancelar
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                }

                return (
                  <li
                    key={genre.id}
                    className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold/20 bg-gold/5 text-gold">
                        <Tag className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-medium text-cream">{genre.name}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
                          <Link
                            href={`/generos/${genre.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="font-mono text-gold/75 transition hover:text-gold"
                          >
                            /generos/{genre.slug}
                          </Link>
                          <span>
                            {usage} {usage === 1 ? "publicação vinculada" : "publicações vinculadas"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 pl-12 sm:pl-0">
                      <button
                        type="button"
                        onClick={() => startEdit(genre)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-gold/25 px-3.5 py-1.5 text-[11px] font-medium text-gold transition hover:border-gold/60 hover:bg-gold/10"
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(genre)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/20 px-3.5 py-1.5 text-[11px] font-medium text-rose-200/80 transition hover:border-rose-400/50 hover:bg-rose-500/10 hover:text-rose-200"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                        Excluir
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <p className="mt-5 flex items-start gap-2 rounded-xl border border-gold/10 bg-night/40 px-3.5 py-2.5 text-[11px] leading-relaxed text-muted/80">
            <RefreshCw className="mt-0.5 h-3 w-3 shrink-0 text-gold/60" aria-hidden="true" />
            Ao excluir um gênero, ele é removido automaticamente de todas as
            publicações que o utilizavam. As publicações continuam no ar.
          </p>
        </section>
      </div>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Excluir gênero"
        tone="danger"
        confirmLabel="Excluir gênero"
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
              Tem certeza de que deseja excluir o gênero{" "}
              <span className="font-medium text-cream">
                “{deleteTarget?.name}”
              </span>
              ?
            </p>
            {deleteUsage > 0 ? (
              <p className="rounded-xl border border-amber-400/25 bg-amber-950/30 px-3 py-2 text-xs text-amber-100">
                {deleteUsage}{" "}
                {deleteUsage === 1
                  ? "publicação usa este gênero e ficará sem ele"
                  : "publicações usam este gênero e ficarão sem ele"}
                . As publicações continuam publicadas normalmente.
              </p>
            ) : (
              <p className="text-xs text-muted">
                Nenhuma publicação está vinculada a este gênero no momento.
              </p>
            )}
          </div>
        }
      />
    </div>
  );
}
