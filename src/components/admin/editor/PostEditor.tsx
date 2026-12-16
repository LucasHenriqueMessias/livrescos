"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookMarked,
  Check,
  ExternalLink,
  EyeOff,
  Globe2,
  Hash,
  Loader2,
  NotebookPen,
  RefreshCw,
  Save,
  Sparkles,
  Star,
  Tag,
  Wand2,
} from "lucide-react";
import AdminErrorBanner from "@/components/admin/AdminErrorBanner";
import AdminLoading from "@/components/admin/AdminLoading";
import CoverUpload from "@/components/admin/CoverUpload";
import RichTextEditor from "@/components/admin/RichTextEditor";
import {
  ToastViewport,
  useToast,
} from "@/components/admin/Toast";
import {
  createPost,
  getGenres,
  getPostById,
  isPostSlugTaken,
  updatePost,
} from "@/lib/firestore-queries";
import { getFirebaseErrorMessage } from "@/lib/firebase-errors";
import { deleteCoverByUrl, isAppStorageUrl } from "@/lib/storage";
import {
  clampPercentage,
  cn,
  isValidSlug,
  slugify,
  stripHtml,
} from "@/lib/utils";
import type { Genre, PostInput } from "@/types";

interface PostEditorProps {
  initialPostId: string | null;
  initialType: "review" | "diary";
  prefillBookTitle: string;
  prefillBookAuthor: string;
  prefillBookGenre: string;
}

interface FormErrors {
  title?: string;
  slug?: string;
  excerpt?: string;
  content?: string;
  coverImageUrl?: string;
  bookTitle?: string;
  bookAuthor?: string;
  genreIds?: string;
  rating?: string;
  amazonAffiliateUrl?: string;
  form?: string;
}

type PostType = "review" | "diary";

function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export default function PostEditor({
  initialPostId,
  initialType,
  prefillBookTitle,
  prefillBookAuthor,
  prefillBookGenre,
}: PostEditorProps) {
  const isEditing = Boolean(initialPostId);

  const [postId, setPostId] = useState<string | null>(initialPostId);
  const [loadingPost, setLoadingPost] = useState(isEditing);
  const [postLoadError, setPostLoadError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  const [genres, setGenres] = useState<Genre[] | null>(null);
  const [genresError, setGenresError] = useState("");
  const prefillGenreRef = useRef(
    isEditing || !prefillBookGenre ? "" : slugify(prefillBookGenre),
  );

  const [type, setType] = useState<PostType>(initialType);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(isEditing);
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [savedCoverUrl, setSavedCoverUrl] = useState("");
  const [published, setPublished] = useState(false);

  const [bookTitle, setBookTitle] = useState(
    isEditing ? "" : prefillBookTitle,
  );
  const [bookAuthor, setBookAuthor] = useState(
    isEditing ? "" : prefillBookAuthor,
  );
  const [genreIds, setGenreIds] = useState<string[]>([]);
  const [rating, setRating] = useState(0);
  const [isPartnership, setIsPartnership] = useState(false);
  const [amazonAffiliateUrl, setAmazonAffiliateUrl] = useState("");

  const [currentBook, setCurrentBook] = useState("");
  const [readingProgress, setReadingProgress] = useState(0);

  const [savedSlug, setSavedSlug] = useState("");
  const [savedPublished, setSavedPublished] = useState(false);
  const [savedType, setSavedType] = useState<PostType | null>(null);

  const [coverUploading, setCoverUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [dirty, setDirty] = useState(false);

  const { toast, notify, dismiss } = useToast();

  const loadGenres = useCallback(async () => {
    setGenresError("");

    try {
      const data = await getGenres();
      setGenres(data);

      const target = prefillGenreRef.current;

      if (target) {
        const match = data.find(
          (genre) => genre.slug === target || slugify(genre.name) === target,
        );

        if (match) {
          setGenreIds((current) =>
            current.includes(match.id) ? current : [...current, match.id],
          );
        }

        prefillGenreRef.current = "";
      }
    } catch (error) {
      console.error("[livrescos] Falha ao carregar gêneros no editor.", error);
      setGenresError(
        getFirebaseErrorMessage(
          error,
          "Não foi possível carregar os gêneros.",
        ),
      );
    }
  }, []);

  useEffect(() => {
    void loadGenres();
  }, [loadGenres]);

  useEffect(() => {
    if (!initialPostId) {
      setLoadingPost(false);
      return;
    }

    let active = true;
    setLoadingPost(true);
    setPostLoadError("");
    setDirty(false);

    getPostById(initialPostId)
      .then((post) => {
        if (!active) {
          return;
        }

        if (!post) {
          setPostLoadError(
            "Publicação não encontrada. Ela pode ter sido excluída do banco de dados.",
          );
          return;
        }

        const postType: PostType = post.type === "diary" ? "diary" : "review";
        const postCover = post.coverImageUrl ?? "";

        setType(postType);
        setTitle(post.title ?? "");
        setSlug(post.slug ?? "");
        setSlugTouched(true);
        setExcerpt(post.excerpt ?? "");
        setContent(post.content ?? "");
        setCoverImageUrl(postCover);
        setSavedCoverUrl(postCover);
        setPublished(Boolean(post.published));
        setBookTitle(post.bookTitle ?? "");
        setBookAuthor(post.bookAuthor ?? "");
        setGenreIds(post.genreIds ?? []);
        setRating(
          typeof post.rating === "number" && post.rating > 0
            ? Math.min(5, Math.round(post.rating))
            : 0,
        );
        setIsPartnership(Boolean(post.isPartnership));
        setAmazonAffiliateUrl(post.amazonAffiliateUrl ?? "");
        setCurrentBook(post.currentBook ?? "");
        setReadingProgress(clampPercentage(post.readingProgress));
        setSavedSlug(post.slug ?? "");
        setSavedPublished(Boolean(post.published));
        setSavedType(postType);
        setDirty(false);
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }

        console.error("[livrescos] Falha ao carregar publicação.", error);
        setPostLoadError(
          getFirebaseErrorMessage(
            error,
            "Não foi possível carregar a publicação para edição.",
          ),
        );
      })
      .finally(() => {
        if (active) {
          setLoadingPost(false);
        }
      });

    return () => {
      active = false;
    };
  }, [initialPostId, reloadToken]);

  useEffect(() => {
    if (!dirty) {
      return;
    }

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [dirty]);

  function confirmLeave(event: React.MouseEvent<HTMLAnchorElement>) {
    if (!dirty || saving) {
      return;
    }

    const shouldLeave = window.confirm(
      "Há alterações não salvas nesta publicação. Deseja sair mesmo assim?",
    );

    if (!shouldLeave) {
      event.preventDefault();
    }
  }

  function clearError(key: keyof FormErrors) {
    setErrors((current) => {
      if (!current[key]) {
        return current;
      }

      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function handleTitleChange(value: string) {
    setTitle(value);
    setDirty(true);

    if (!slugTouched) {
      setSlug(slugify(value));
    }

    clearError("title");
    clearError("slug");
  }

  function handleSlugChange(value: string) {
    setSlugTouched(true);
    setSlug(value);
    setDirty(true);
    clearError("slug");
  }

  function handleTypeChange(nextType: PostType) {
    if (nextType === type) {
      return;
    }

    setType(nextType);
    setDirty(true);
    clearError("genreIds");
    clearError("bookTitle");
    clearError("bookAuthor");
    clearError("amazonAffiliateUrl");
    clearError("form");
  }

  function handleCoverChange(nextUrl: string) {
    if (nextUrl === coverImageUrl) {
      return;
    }

    if (
      coverImageUrl &&
      coverImageUrl !== savedCoverUrl &&
      coverImageUrl !== nextUrl &&
      isAppStorageUrl(coverImageUrl)
    ) {
      void deleteCoverByUrl(coverImageUrl);
    }

    setCoverImageUrl(nextUrl);
    setDirty(true);
    clearError("coverImageUrl");
  }

  function toggleGenre(genreId: string) {
    setGenreIds((current) =>
      current.includes(genreId)
        ? current.filter((id) => id !== genreId)
        : [...current, genreId],
    );
    setDirty(true);
    clearError("genreIds");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) {
      return;
    }

    if (coverUploading) {
      setErrors({
        form: "Aguarde o envio da capa terminar antes de salvar.",
      });
      return;
    }

    const cleanTitle = title.trim();
    const cleanSlug = slug.trim().toLowerCase();
    const cleanExcerpt = excerpt.trim();
    const cleanCover = coverImageUrl.trim();
    const cleanBookTitle = bookTitle.trim();
    const cleanBookAuthor = bookAuthor.trim();
    const cleanAmazon = amazonAffiliateUrl.trim();
    const cleanCurrentBook = currentBook.trim();
    const plainContent = stripHtml(content);

    const nextErrors: FormErrors = {};

    if (cleanTitle.length < 3) {
      nextErrors.title = "Informe um título com pelo menos 3 caracteres.";
    } else if (cleanTitle.length > 140) {
      nextErrors.title = "O título deve ter no máximo 140 caracteres.";
    }

    if (!cleanSlug) {
      nextErrors.slug = "Informe o slug da publicação.";
    } else if (!isValidSlug(cleanSlug)) {
      nextErrors.slug =
        "Use apenas letras minúsculas, números e hífens (ex.: meu-novo-post).";
    }

    if (cleanExcerpt.length < 10) {
      nextErrors.excerpt = "Escreva um resumo com pelo menos 10 caracteres.";
    } else if (cleanExcerpt.length > 240) {
      nextErrors.excerpt = "O resumo deve ter no máximo 240 caracteres.";
    }

    if (plainContent.length === 0) {
      nextErrors.content = "Escreva o conteúdo da publicação antes de salvar.";
    } else if (plainContent.length < 20) {
      nextErrors.content =
        "O conteúdo está muito curto. Escreva pelo menos algumas frases.";
    }

    if (!cleanCover && published) {
      nextErrors.coverImageUrl =
        "Envie uma imagem de capa para publicar a publicação.";
    }

    if (type === "review") {
      if (cleanBookTitle.length < 2) {
        nextErrors.bookTitle = "Informe o título do livro resenhado.";
      }

      if (cleanBookAuthor.length < 2) {
        nextErrors.bookAuthor = "Informe quem escreveu o livro.";
      }

      if (genreIds.length === 0) {
        nextErrors.genreIds =
          genres !== null && genres.length === 0
            ? "Cadastre pelo menos um gênero no painel antes de salvar uma resenha."
            : "Selecione pelo menos um gênero.";
      }

      if (!Number.isInteger(rating) || rating < 0 || rating > 5) {
        nextErrors.rating = "A avaliação deve ficar entre 1 e 5 estrelas.";
      }

      if (cleanAmazon && !isValidHttpUrl(cleanAmazon)) {
        nextErrors.amazonAffiliateUrl =
          "Informe um endereço completo começando por http:// ou https://.";
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSaving(true);

    try {
      const slugTaken = await isPostSlugTaken(cleanSlug, postId ?? undefined);

      if (slugTaken) {
        setErrors({
          slug: "Já existe uma publicação com este slug. Escolha outro.",
        });
        return;
      }

      const base = {
        slug: cleanSlug,
        type,
        title: cleanTitle,
        content,
        excerpt: cleanExcerpt,
        coverImageUrl: cleanCover,
        published,
      };

      const payload: PostInput =
        type === "review"
          ? {
              ...base,
              bookTitle: cleanBookTitle,
              bookAuthor: cleanBookAuthor,
              genreIds,
              rating: rating > 0 ? rating : undefined,
              isPartnership,
              amazonAffiliateUrl: cleanAmazon || undefined,
              currentBook: undefined,
              readingProgress: undefined,
            }
          : {
              ...base,
              bookTitle: undefined,
              bookAuthor: undefined,
              genreIds: undefined,
              rating: undefined,
              isPartnership: undefined,
              amazonAffiliateUrl: undefined,
              currentBook: cleanCurrentBook || undefined,
              readingProgress: clampPercentage(readingProgress),
            };

      if (postId) {
        await updatePost(postId, payload);

        if (
          savedCoverUrl &&
          savedCoverUrl !== cleanCover &&
          isAppStorageUrl(savedCoverUrl)
        ) {
          void deleteCoverByUrl(savedCoverUrl);
        }

        setCoverImageUrl(cleanCover);
        setSavedCoverUrl(cleanCover);
        setSavedSlug(cleanSlug);
        setSavedPublished(published);
        setSavedType(type);
        setDirty(false);
        notify("Alterações salvas com sucesso.", "success");
      } else {
        const createdId = await createPost(payload);

        setPostId(createdId);
        setSlugTouched(true);
        setSavedCoverUrl(cleanCover);
        setSavedSlug(cleanSlug);
        setSavedPublished(published);
        setSavedType(type);
        setDirty(false);

        window.history.replaceState(
          null,
          "",
          `/admin/editor?id=${encodeURIComponent(createdId)}`,
        );

        notify(
          published
            ? "Publicação criada e já está no ar!"
            : "Rascunho salvo com sucesso.",
          "success",
        );
      }
    } catch (error) {
      console.error("[livrescos] Falha ao salvar publicação.", error);
      setErrors({
        form: getFirebaseErrorMessage(
          error,
          "Não foi possível salvar a publicação. Tente novamente.",
        ),
      });
    } finally {
      setSaving(false);
    }
  }

  if (loadingPost) {
    return <AdminLoading label="Carregando publicação…" />;
  }

  if (postLoadError) {
    return (
      <div>
        <AdminErrorBanner
          message={postLoadError}
          onRetry={() => setReloadToken((token) => token + 1)}
        />
        <Link href="/admin?tab=posts" className="btn-ghost px-4 py-2 text-xs">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Voltar para publicações
        </Link>
      </div>
    );
  }

  const isReview = type === "review";
  const heading = postId
    ? "Editar publicação"
    : isReview
      ? "Nova resenha"
      : "Nova entrada do diário";
  const slugPreview = slug.trim() || slugify(title) || "meu-post";
  const canViewPost = Boolean(postId && savedPublished && savedSlug);
  const willConvertType = Boolean(
    postId && savedType !== null && savedType !== type,
  );
  const progressPreview = clampPercentage(readingProgress);
  const busy = saving || coverUploading;

  const saveLabel = saving
    ? "Salvando…"
    : postId
      ? published
        ? "Salvar alterações"
        : "Salvar rascunho"
      : published
        ? "Publicar agora"
        : "Salvar rascunho";

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin?tab=posts"
          onClick={confirmLeave}
          className="inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-gold"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Voltar para publicações
        </Link>

        {canViewPost && (
          <Link
            href={`/post/${savedSlug}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-gold/25 px-3.5 py-1.5 text-xs font-medium text-gold transition hover:border-gold/60 hover:bg-gold/10"
          >
            Ver no site
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>

      <div className="mb-6 lg:hidden">
        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-gold">
          Editor
        </p>
        <h2 className="mt-2 font-serif text-3xl leading-tight text-cream">
          {heading}
        </h2>
      </div>

      <section className="glass-card mb-5 p-5 sm:p-6">
        <h2 className="font-serif text-lg text-cream">Tipo de publicação</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Resenhas têm nota, gêneros e link de compra. Entradas do diário
          mostram o livro atual e o progresso de leitura.
        </p>

        <div
          role="radiogroup"
          aria-label="Tipo de publicação"
          className="mt-4 grid gap-3 sm:grid-cols-2"
        >
          <button
            type="button"
            role="radio"
            aria-checked={isReview}
            onClick={() => handleTypeChange("review")}
            disabled={saving}
            className={cn(
              "flex items-start gap-3 rounded-2xl border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-60",
              isReview
                ? "border-gold/50 bg-gold/10 shadow-inner-gold"
                : "border-gold/15 bg-night/40 hover:border-gold/35",
            )}
          >
            <span
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border",
                isReview
                  ? "border-gold/50 bg-gold/15 text-gold"
                  : "border-gold/20 bg-night/60 text-muted",
              )}
            >
              <BookMarked className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span
                className={cn(
                  "flex items-center gap-2 text-sm font-semibold",
                  isReview ? "text-gold" : "text-cream",
                )}
              >
                Resenha
                {isReview && (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </span>
              <span className="mt-1 block text-[11px] leading-relaxed text-muted">
                Análise de um livro com avaliação em estrelas, gêneros e
                eventual parceria.
              </span>
            </span>
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={!isReview}
            onClick={() => handleTypeChange("diary")}
            disabled={saving}
            className={cn(
              "flex items-start gap-3 rounded-2xl border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-60",
              !isReview
                ? "border-indigo-400/50 bg-indigo-950/30 shadow-inner-gold"
                : "border-gold/15 bg-night/40 hover:border-gold/35",
            )}
          >
            <span
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border",
                !isReview
                  ? "border-indigo-400/40 bg-indigo-950/50 text-gold"
                  : "border-gold/20 bg-night/60 text-muted",
              )}
            >
              <NotebookPen className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span
                className={cn(
                  "flex items-center gap-2 text-sm font-semibold",
                  !isReview ? "text-cream" : "text-cream",
                )}
              >
                Diário de leitura
                {!isReview && (
                  <Check className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                )}
              </span>
              <span className="mt-1 block text-[11px] leading-relaxed text-muted">
                Registro pessoal da rotina de leitura, com livro atual e
                progresso.
              </span>
            </span>
          </button>
        </div>

        {willConvertType && (
          <p className="mt-4 flex items-start gap-2 rounded-xl border border-amber-400/25 bg-amber-950/25 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-100">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
            Ao salvar como {isReview ? "Resenha" : "Diário"}, os campos
            específicos do outro tipo serão removidos desta publicação.
          </p>
        )}
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="space-y-5">
          <section className="glass-card p-5 sm:p-6">
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="post-title"
                  className="block text-xs font-medium text-muted"
                >
                  Título <span className="text-gold">*</span>
                </label>
                <input
                  id="post-title"
                  type="text"
                  value={title}
                  maxLength={140}
                  disabled={saving}
                  onChange={(event) => handleTitleChange(event.target.value)}
                  placeholder={
                    isReview
                      ? "Ex.: Entre estrelas e dragões: uma resenha de O céu que nos pertence"
                      : "Ex.: Domingo à tarde: primeiras páginas de uma nova leitura"
                  }
                  aria-invalid={Boolean(errors.title) || undefined}
                  className={cn(
                    "field mt-1.5",
                    errors.title && "border-rose-400/60",
                  )}
                />
                {errors.title && (
                  <p role="alert" className="mt-1.5 text-[11px] text-rose-300">
                    {errors.title}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="post-slug"
                  className="block text-xs font-medium text-muted"
                >
                  Slug (endereço na URL) <span className="text-gold">*</span>
                </label>
                <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                  <div className="relative min-w-0 flex-1">
                    <Hash
                      className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gold/60"
                      aria-hidden="true"
                    />
                    <input
                      id="post-slug"
                      type="text"
                      value={slug}
                      disabled={saving}
                      onChange={(event) => handleSlugChange(event.target.value)}
                      onBlur={() => {
                        if (slug.trim()) {
                          setSlug(slugify(slug));
                        }
                      }}
                      placeholder="meu-novo-post"
                      aria-invalid={Boolean(errors.slug) || undefined}
                      className={cn(
                        "field pl-9 font-mono text-xs",
                        errors.slug && "border-rose-400/60",
                      )}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSlug(slugify(title));
                      setSlugTouched(true);
                      setDirty(true);
                      clearError("slug");
                    }}
                    disabled={saving || !title.trim()}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-gold/25 px-3.5 py-2.5 text-[11px] font-medium text-gold transition hover:border-gold/55 hover:bg-gold/10 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Gerar pelo título
                  </button>
                </div>
                <p className="mt-1.5 break-all text-[11px] text-muted/70">
                  Endereço público:{" "}
                  <span className="font-mono text-gold/80">
                    /post/{slugPreview}
                  </span>
                </p>
                {errors.slug && (
                  <p role="alert" className="mt-1.5 text-[11px] text-rose-300">
                    {errors.slug}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="post-excerpt"
                    className="block text-xs font-medium text-muted"
                  >
                    Resumo (excerpt) <span className="text-gold">*</span>
                  </label>
                  <span
                    className={cn(
                      "text-[10px]",
                      excerpt.trim().length > 240
                        ? "text-rose-300"
                        : "text-muted/60",
                    )}
                  >
                    {excerpt.trim().length}/240
                  </span>
                </div>
                <textarea
                  id="post-excerpt"
                  rows={3}
                  value={excerpt}
                  maxLength={260}
                  disabled={saving}
                  onChange={(event) => {
                    setExcerpt(event.target.value);
                    setDirty(true);
                    clearError("excerpt");
                  }}
                  placeholder="Um parágrafo curto que aparece nos cards do feed e nas prévias de compartilhamento."
                  aria-invalid={Boolean(errors.excerpt) || undefined}
                  className={cn(
                    "field mt-1.5 resize-y leading-relaxed",
                    errors.excerpt && "border-rose-400/60",
                  )}
                />
                {errors.excerpt && (
                  <p role="alert" className="mt-1.5 text-[11px] text-rose-300">
                    {errors.excerpt}
                  </p>
                )}
              </div>
            </div>
          </section>

          <section className="glass-card p-5 sm:p-6">
            <div className="mb-4">
              <h2 className="font-serif text-lg text-cream">Conteúdo</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Use a barra de ferramentas para dar ritmo ao texto: títulos,
                listas, citações, links e negrito.
              </p>
            </div>

            <RichTextEditor
              value={content}
              onChange={(html) => {
                setContent(html);
                setDirty(true);
                clearError("content");
              }}
              placeholder={
                isReview
                  ? "Conte sobre a leitura: o que te marcou, personagens, escrita, ritmo e para quem você recomenda…"
                  : "Como foi seu dia de leitura? Conte sobre o livro atual, metas, descobertas e sentimentos…"
              }
              error={errors.content}
            />
          </section>

          {isReview ? (
            <section className="glass-card p-5 sm:p-6">
              <div className="mb-4 flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/25 bg-gold/10 text-gold">
                  <BookMarked className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-serif text-lg leading-tight text-cream">
                    Dados da resenha
                  </h2>
                  <p className="text-[11px] text-muted">
                    Informações do livro, classificação e parceria.
                  </p>
                </div>
              </div>

              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="review-book-title"
                      className="block text-xs font-medium text-muted"
                    >
                      Título do livro <span className="text-gold">*</span>
                    </label>
                    <input
                      id="review-book-title"
                      type="text"
                      value={bookTitle}
                      maxLength={140}
                      disabled={saving}
                      onChange={(event) => {
                        setBookTitle(event.target.value);
                        setDirty(true);
                        clearError("bookTitle");
                      }}
                      placeholder="Ex.: O céu que nos pertence"
                      aria-invalid={Boolean(errors.bookTitle) || undefined}
                      className={cn(
                        "field mt-1.5",
                        errors.bookTitle && "border-rose-400/60",
                      )}
                    />
                    {errors.bookTitle && (
                      <p role="alert" className="mt-1.5 text-[11px] text-rose-300">
                        {errors.bookTitle}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="review-book-author"
                      className="block text-xs font-medium text-muted"
                    >
                      Autor(a) do livro <span className="text-gold">*</span>
                    </label>
                    <input
                      id="review-book-author"
                      type="text"
                      value={bookAuthor}
                      maxLength={120}
                      disabled={saving}
                      onChange={(event) => {
                        setBookAuthor(event.target.value);
                        setDirty(true);
                        clearError("bookAuthor");
                      }}
                      placeholder="Ex.: Ana Clara Bastos"
                      aria-invalid={Boolean(errors.bookAuthor) || undefined}
                      className={cn(
                        "field mt-1.5",
                        errors.bookAuthor && "border-rose-400/60",
                      )}
                    />
                    {errors.bookAuthor && (
                      <p role="alert" className="mt-1.5 text-[11px] text-rose-300">
                        {errors.bookAuthor}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="block text-xs font-medium text-muted">
                      Gêneros <span className="text-gold">*</span>
                    </span>
                    {genreIds.length > 0 && (
                      <span className="text-[10px] font-medium text-gold/80">
                        {genreIds.length}{" "}
                        {genreIds.length === 1 ? "selecionado" : "selecionados"}
                      </span>
                    )}
                  </div>

                  <div className="mt-2">
                    {genres === null ? (
                      genresError ? (
                        <div className="flex flex-col gap-2 rounded-xl border border-rose-400/25 bg-rose-950/25 px-3.5 py-2.5 text-xs text-rose-200 sm:flex-row sm:items-center sm:justify-between">
                          <span>{genresError}</span>
                          <button
                            type="button"
                            onClick={() => {
                              void loadGenres();
                            }}
                            className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-gold transition hover:text-gold-soft"
                          >
                            <RefreshCw className="h-3 w-3" aria-hidden="true" />
                            Tentar novamente
                          </button>
                        </div>
                      ) : (
                        <p className="inline-flex items-center gap-2 text-xs text-muted">
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin text-gold"
                            aria-hidden="true"
                          />
                          Carregando gêneros…
                        </p>
                      )
                    ) : genres.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-gold/25 px-4 py-3 text-xs leading-relaxed text-muted">
                        Nenhum gênero cadastrado ainda.{" "}
                        <Link
                          href="/admin?tab=genres"
                          className="font-medium text-gold transition hover:text-gold-soft"
                        >
                          Cadastre gêneros no painel
                        </Link>{" "}
                        para classificar suas resenhas.
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {genres.map((genre) => {
                          const selected = genreIds.includes(genre.id);

                          return (
                            <button
                              key={genre.id}
                              type="button"
                              aria-pressed={selected}
                              disabled={saving}
                              onClick={() => toggleGenre(genre.id)}
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-60",
                                selected
                                  ? "border-gold/60 bg-gold/15 text-gold"
                                  : "border-gold/15 bg-night/50 text-muted hover:border-gold/40 hover:text-cream",
                              )}
                            >
                              {selected ? (
                                <Check className="h-3 w-3" aria-hidden="true" />
                              ) : (
                                <Tag className="h-3 w-3 opacity-60" aria-hidden="true" />
                              )}
                              {genre.name}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {errors.genreIds && (
                    <p role="alert" className="mt-1.5 text-[11px] text-rose-300">
                      {errors.genreIds}
                    </p>
                  )}
                </div>

                <div>
                  <span className="block text-xs font-medium text-muted">
                    Avaliação (opcional)
                  </span>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <div
                      role="group"
                      aria-label="Avaliação em estrelas"
                      className="flex items-center gap-0.5"
                    >
                      {[1, 2, 3, 4, 5].map((value) => (
                        <button
                          key={value}
                          type="button"
                          disabled={saving}
                          onClick={() => {
                            setRating((current) =>
                              current === value ? 0 : value,
                            );
                            setDirty(true);
                            clearError("rating");
                          }}
                          aria-label={`${value} ${value === 1 ? "estrela" : "estrelas"}`}
                          aria-pressed={rating >= value}
                          className="rounded-full p-1 transition hover:scale-110 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <Star
                            className={cn(
                              "h-7 w-7 transition",
                              value <= rating
                                ? "fill-gold text-gold drop-shadow-[0_0_8px_rgba(245,199,103,0.35)]"
                                : "fill-transparent text-muted/35 hover:text-gold/60",
                            )}
                            aria-hidden="true"
                          />
                        </button>
                      ))}
                    </div>

                    <span className="text-xs text-muted">
                      {rating > 0
                        ? `${rating.toFixed(1).replace(".", ",")} de 5 estrelas`
                        : "Sem nota — clique nas estrelas para avaliar"}
                    </span>

                    {rating > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setRating(0);
                          setDirty(true);
                        }}
                        disabled={saving}
                        className="text-[11px] font-medium text-gold/80 transition hover:text-gold disabled:opacity-50"
                      >
                        Limpar nota
                      </button>
                    )}
                  </div>
                  {errors.rating && (
                    <p role="alert" className="mt-1.5 text-[11px] text-rose-300">
                      {errors.rating}
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-gold/10 bg-night/40 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-2.5">
                      <Sparkles
                        className="mt-0.5 h-4 w-4 shrink-0 text-gold"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-sm font-medium text-cream">
                          Esta resenha é uma parceria
                        </p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                          Ative para exibir o selo “Parceria” na publicação e
                          destacá-la na página de parcerias.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={isPartnership}
                      aria-label="Marcar resenha como parceria"
                      disabled={saving}
                      onClick={() => {
                        setIsPartnership((current) => !current);
                        setDirty(true);
                      }}
                      className={cn(
                        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition disabled:cursor-not-allowed disabled:opacity-60",
                        isPartnership
                          ? "border-gold/60 bg-gold/80"
                          : "border-gold/20 bg-night/70",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "inline-block h-4 w-4 rounded-full transition",
                          isPartnership
                            ? "translate-x-[22px] bg-night"
                            : "translate-x-[3px] bg-muted",
                        )}
                      />
                    </button>
                  </div>

                  <div className="mt-4 border-t border-gold/10 pt-4">
                    <label
                      htmlFor="review-amazon-url"
                      className="block text-xs font-medium text-muted"
                    >
                      Link de afiliado da Amazon (opcional)
                    </label>
                    <input
                      id="review-amazon-url"
                      type="url"
                      inputMode="url"
                      value={amazonAffiliateUrl}
                      disabled={saving}
                      onChange={(event) => {
                        setAmazonAffiliateUrl(event.target.value);
                        setDirty(true);
                        clearError("amazonAffiliateUrl");
                      }}
                      placeholder="https://www.amazon.com.br/..."
                      aria-invalid={Boolean(errors.amazonAffiliateUrl) || undefined}
                      className={cn(
                        "field mt-1.5",
                        errors.amazonAffiliateUrl && "border-rose-400/60",
                      )}
                    />
                    <p className="mt-1.5 text-[11px] leading-relaxed text-muted/70">
                      Quando preenchido, aparece o botão “Comprar na Amazon” no
                      fim da resenha.
                    </p>
                    {errors.amazonAffiliateUrl && (
                      <p role="alert" className="mt-1.5 text-[11px] text-rose-300">
                        {errors.amazonAffiliateUrl}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </section>
          ) : (
            <section className="glass-card p-5 sm:p-6">
              <div className="mb-4 flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-indigo-400/35 bg-indigo-950/40 text-gold">
                  <NotebookPen className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-serif text-lg leading-tight text-cream">
                    Dados do diário
                  </h2>
                  <p className="text-[11px] text-muted">
                    Livro atual e progresso da leitura.
                  </p>
                </div>
              </div>

              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="diary-current-book"
                    className="block text-xs font-medium text-muted"
                  >
                    Livro atual (opcional)
                  </label>
                  <input
                    id="diary-current-book"
                    type="text"
                    value={currentBook}
                    maxLength={140}
                    disabled={saving}
                    onChange={(event) => {
                      setCurrentBook(event.target.value);
                      setDirty(true);
                    }}
                    placeholder="Ex.: O céu que nos pertence"
                    className="field mt-1.5"
                  />
                  <p className="mt-1.5 text-[11px] leading-relaxed text-muted/70">
                    Aparece como “Lendo …” nos cards e no topo da entrada.
                  </p>
                </div>

                <div className="rounded-2xl border border-gold/10 bg-night/40 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <label
                      htmlFor="diary-progress"
                      className="text-xs font-medium text-muted"
                    >
                      Progresso da leitura
                    </label>
                    <output
                      htmlFor="diary-progress"
                      className="rounded-full border border-gold/25 bg-gold/10 px-2.5 py-0.5 text-xs font-semibold text-gold"
                    >
                      {progressPreview}%
                    </output>
                  </div>
                  <input
                    id="diary-progress"
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={progressPreview}
                    disabled={saving}
                    onChange={(event) => {
                      setReadingProgress(Number(event.target.value));
                      setDirty(true);
                    }}
                    className="mt-4 h-2 w-full cursor-pointer appearance-none rounded-full bg-surface accent-gold ring-1 ring-inset ring-gold/15 disabled:cursor-not-allowed disabled:opacity-60"
                  />
                  <div className="mt-2 flex items-center justify-between text-[10px] uppercase tracking-wider text-muted/60">
                    <span>0%</span>
                    <span>50%</span>
                    <span>100%</span>
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>

        <div className="space-y-5 lg:sticky lg:top-6">
          <section className="glass-card p-5">
            <h2 className="font-serif text-lg text-cream">Publicação</h2>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              Escolha se a publicação fica visível no site ou guardada como
              rascunho.
            </p>

            <div
              role="radiogroup"
              aria-label="Status de publicação"
              className="mt-4 grid grid-cols-2 gap-1.5 rounded-2xl border border-gold/15 bg-night/50 p-1.5"
            >
              <button
                type="button"
                role="radio"
                aria-checked={!published}
                disabled={saving}
                onClick={() => {
                  if (published) {
                    setPublished(false);
                    setDirty(true);
                  }
                }}
                className={cn(
                  "inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-60",
                  !published
                    ? "bg-surface text-cream shadow-inner-gold ring-1 ring-inset ring-gold/20"
                    : "text-muted hover:text-cream",
                )}
              >
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                Rascunho
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={published}
                disabled={saving}
                onClick={() => {
                  if (!published) {
                    setPublished(true);
                    setDirty(true);
                  }
                }}
                className={cn(
                  "inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-60",
                  published
                    ? "bg-gold/15 text-gold shadow-inner-gold ring-1 ring-inset ring-gold/30"
                    : "text-muted hover:text-cream",
                )}
              >
                <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                Publicado
              </button>
            </div>

            <p className="mt-2.5 text-[11px] leading-relaxed text-muted/75">
              {published
                ? "Ficará visível no site assim que você salvar."
                : "Só você vê enquanto estiver como rascunho. Você pode publicar depois."}
            </p>

            {errors.form && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-rose-400/30 bg-rose-950/35 px-3.5 py-2.5 text-xs leading-relaxed text-rose-200"
              >
                {errors.form}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              aria-busy={saving}
              className="btn-gold mt-5 w-full py-3 text-xs disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : published ? (
                <Globe2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              {saveLabel}
            </button>

            {coverUploading && (
              <p
                role="status"
                className="mt-2.5 text-center text-[11px] text-gold/85"
              >
                Enviando capa… o salvamento é liberado em instantes.
              </p>
            )}

            <Link
              href="/admin?tab=posts"
              onClick={confirmLeave}
              className="mt-3 inline-flex w-full items-center justify-center rounded-full border border-gold/15 px-4 py-2 text-[11px] font-medium text-muted transition hover:border-gold/40 hover:text-cream"
            >
              Cancelar e voltar
            </Link>
          </section>

          <section className="glass-card p-5">
            <CoverUpload
              value={coverImageUrl}
              onChange={handleCoverChange}
              onUploadingChange={setCoverUploading}
              folder="covers/posts"
              label="Capa da publicação"
              helperText="JPG, PNG, WebP, GIF ou AVIF · até 5 MB. Proporção recomendada: 16:10 (ex.: 1600×1000 px)."
              variant="landscape"
              disabled={saving}
            />
            {errors.coverImageUrl && (
              <p role="alert" className="mt-2 text-[11px] text-rose-300">
                {errors.coverImageUrl}
              </p>
            )}
          </section>
        </div>
      </div>

      <ToastViewport toast={toast} onDismiss={dismiss} />
    </form>
  );
}
