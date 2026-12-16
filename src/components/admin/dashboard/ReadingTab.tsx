"use client";

import { useCallback, useEffect, useState } from "react";
import { Flame, Loader2, RefreshCw, Save } from "lucide-react";
import CoverUpload from "@/components/admin/CoverUpload";
import AdminErrorBanner from "@/components/admin/AdminErrorBanner";
import CoverImage from "@/components/ui/CoverImage";
import type { NotifyFn } from "@/components/admin/dashboard/AdminDashboard";
import { getSiteSettings, updateCurrentlyReading } from "@/lib/firestore-queries";
import { getFirebaseErrorMessage } from "@/lib/firebase-errors";
import { deleteCoverByUrl, isAppStorageUrl } from "@/lib/storage";
import { clampPercentage, cn } from "@/lib/utils";

interface ReadingTabProps {
  notify: NotifyFn;
}

interface ReadingErrors {
  bookTitle?: string;
  author?: string;
  form?: string;
}

function ReadingSkeleton() {
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_360px]" aria-hidden="true">
      <div className="glass-card h-[430px] animate-pulse" />
      <div className="glass-card h-64 animate-pulse" />
    </div>
  );
}

export default function ReadingTab({ notify }: ReadingTabProps) {
  const [active, setActive] = useState(true);
  const [bookTitle, setBookTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [persistedCover, setPersistedCover] = useState("");
  const [progress, setProgress] = useState(0);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);
  const [errors, setErrors] = useState<ReadingErrors>({});

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    try {
      const settings = await getSiteSettings();
      const reading = settings?.currentlyReading;

      if (reading) {
        setActive(Boolean(reading.active));
        setBookTitle(reading.bookTitle ?? "");
        setAuthor(reading.author ?? "");
        const storedCover = reading.coverUrl ?? "";
        setCoverUrl(storedCover);
        setPersistedCover(storedCover);
        setProgress(clampPercentage(reading.progressPercentage));
      } else {
        setActive(true);
        setBookTitle("");
        setAuthor("");
        setCoverUrl("");
        setPersistedCover("");
        setProgress(0);
      }

      setErrors({});
    } catch (error) {
      console.error("[livrescos] Falha ao carregar 'Lendo atualmente'.", error);
      setLoadError(
        getFirebaseErrorMessage(
          error,
          "Não foi possível carregar as configurações do cartão de leitura.",
        ),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function handleCoverChange(nextUrl: string) {
    if (
      coverUrl &&
      coverUrl !== persistedCover &&
      coverUrl !== nextUrl &&
      isAppStorageUrl(coverUrl)
    ) {
      void deleteCoverByUrl(coverUrl);
    }

    setCoverUrl(nextUrl);

    if (errors.form) {
      setErrors((current) => ({ ...current, form: undefined }));
    }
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

    const title = bookTitle.trim();
    const writer = author.trim();
    const nextErrors: ReadingErrors = {};

    if (active) {
      if (title.length < 2) {
        nextErrors.bookTitle = "Informe o título do livro que está lendo.";
      }

      if (writer.length < 2) {
        nextErrors.author = "Informe quem escreveu o livro.";
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSaving(true);

    try {
      const roundedProgress = Math.min(100, Math.max(0, Math.round(progress)));
      const nextCover = coverUrl.trim();

      await updateCurrentlyReading({
        active,
        bookTitle: title,
        author: writer,
        coverUrl: nextCover,
        progressPercentage: roundedProgress,
      });

      if (
        persistedCover &&
        persistedCover !== nextCover &&
        isAppStorageUrl(persistedCover)
      ) {
        void deleteCoverByUrl(persistedCover);
      }

      setBookTitle(title);
      setAuthor(writer);
      setCoverUrl(nextCover);
      setPersistedCover(nextCover);
      setProgress(roundedProgress);

      notify(
        active
          ? "Cartão “Lendo atualmente” salvo e exibido na página inicial."
          : "Cartão “Lendo atualmente” salvo e oculto da página inicial.",
        "success",
      );
    } catch (error) {
      console.error("[livrescos] Falha ao salvar 'Lendo atualmente'.", error);
      setErrors({
        form: getFirebaseErrorMessage(
          error,
          "Não foi possível salvar o cartão de leitura. Tente novamente.",
        ),
      });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div>
        {loadError ? (
          <AdminErrorBanner message={loadError} onRetry={() => void loadData()} />
        ) : null}
        <ReadingSkeleton />
      </div>
    );
  }

  const previewTitle = bookTitle.trim() || "Título do livro";
  const previewAuthor = author.trim() || "Nome de quem escreve";
  const previewProgress = clampPercentage(progress);
  const busy = saving || coverUploading;

  return (
    <div>
      {loadError && (
        <AdminErrorBanner message={loadError} onRetry={() => void loadData()} />
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_360px] lg:items-start">
        <form onSubmit={handleSubmit} noValidate className="glass-card p-5 sm:p-6">
          <div className="flex flex-col gap-4 border-b border-gold/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold/25 bg-gold/10 text-gold">
                <Flame className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-serif text-xl leading-tight text-cream">
                  Cartão “Lendo atualmente”
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Estas informações aparecem no destaque da página inicial.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "text-[11px] font-medium",
                  active ? "text-gold" : "text-muted",
                )}
              >
                {active ? "Exibindo na home" : "Oculto na home"}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={active}
                aria-label="Exibir cartão na página inicial"
                disabled={saving}
                onClick={() => {
                  setActive((current) => !current);
                  if (errors.bookTitle || errors.author) {
                    setErrors({});
                  }
                }}
                className={cn(
                  "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition disabled:cursor-not-allowed disabled:opacity-60",
                  active
                    ? "border-gold/60 bg-gold/80"
                    : "border-gold/20 bg-night/70",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "inline-block h-4 w-4 rounded-full transition",
                    active
                      ? "translate-x-[22px] bg-night"
                      : "translate-x-[3px] bg-muted",
                  )}
                />
              </button>
            </div>
          </div>

          <div className="mt-5 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="reading-book-title"
                  className="block text-xs font-medium text-muted"
                >
                  Título do livro {active && <span className="text-gold">*</span>}
                </label>
                <input
                  id="reading-book-title"
                  type="text"
                  value={bookTitle}
                  maxLength={120}
                  disabled={saving}
                  onChange={(event) => {
                    setBookTitle(event.target.value);
                    if (errors.bookTitle) {
                      setErrors((current) => ({ ...current, bookTitle: undefined }));
                    }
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
                  htmlFor="reading-author"
                  className="block text-xs font-medium text-muted"
                >
                  Autor(a) {active && <span className="text-gold">*</span>}
                </label>
                <input
                  id="reading-author"
                  type="text"
                  value={author}
                  maxLength={100}
                  disabled={saving}
                  onChange={(event) => {
                    setAuthor(event.target.value);
                    if (errors.author) {
                      setErrors((current) => ({ ...current, author: undefined }));
                    }
                  }}
                  placeholder="Ex.: Ana Clara Bastos"
                  aria-invalid={Boolean(errors.author) || undefined}
                  className={cn(
                    "field mt-1.5",
                    errors.author && "border-rose-400/60",
                  )}
                />
                {errors.author && (
                  <p role="alert" className="mt-1.5 text-[11px] text-rose-300">
                    {errors.author}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-[auto_1fr] sm:items-start">
              <CoverUpload
                value={coverUrl}
                onChange={handleCoverChange}
                onUploadingChange={setCoverUploading}
                folder="covers/currently-reading"
                label="Capa do livro (opcional)"
                helperText="JPG, PNG, WebP, GIF ou AVIF · até 5 MB. Sem capa, usamos a arte celestial padrão."
                variant="book"
                disabled={saving}
              />

              <div className="rounded-2xl border border-gold/10 bg-night/40 p-4">
                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor="reading-progress"
                    className="text-xs font-medium text-muted"
                  >
                    Progresso da leitura
                  </label>
                  <output
                    htmlFor="reading-progress"
                    className="rounded-full border border-gold/25 bg-gold/10 px-2.5 py-0.5 text-xs font-semibold text-gold"
                  >
                    {previewProgress}%
                  </output>
                </div>

                <input
                  id="reading-progress"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={previewProgress}
                  disabled={saving}
                  onChange={(event) => setProgress(Number(event.target.value))}
                  className="mt-4 h-2 w-full cursor-pointer appearance-none rounded-full bg-surface accent-gold ring-1 ring-inset ring-gold/15 disabled:cursor-not-allowed disabled:opacity-60"
                />

                <div className="mt-2 flex items-center justify-between text-[10px] uppercase tracking-wider text-muted/60">
                  <span>0%</span>
                  <span>50%</span>
                  <span>100%</span>
                </div>

                <p className="mt-4 text-[11px] leading-relaxed text-muted/75">
                  Arraste para indicar quanto da leitura já foi concluído. A
                  barra de progresso aparece na home e ajuda os leitores a
                  acompanhar sua rotina.
                </p>
              </div>
            </div>

            {errors.form && (
              <p
                role="alert"
                className="rounded-xl border border-rose-400/30 bg-rose-950/35 px-3.5 py-2.5 text-xs leading-relaxed text-rose-200"
              >
                {errors.form}
              </p>
            )}

            <div className="flex flex-col gap-3 border-t border-gold/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[11px] leading-relaxed text-muted/70">
                {coverUploading
                  ? "Enviando a capa para o Cloudinary…"
                  : "As alterações valem para o site assim que você salvar."}
              </p>

              <button
                type="submit"
                disabled={busy}
                aria-busy={saving}
                className="btn-gold shrink-0 px-5 py-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="h-4 w-4" aria-hidden="true" />
                )}
                {saving ? "Salvando…" : "Salvar alterações"}
              </button>
            </div>
          </div>
        </form>

        <aside className="glass-card p-5 lg:sticky lg:top-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-lg text-cream">
              Prévia na página inicial
            </h2>
            <span
              className={cn(
                "rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]",
                active
                  ? "border-emerald-400/30 bg-emerald-950/40 text-emerald-200"
                  : "border-slate-400/25 bg-slate-800/50 text-slate-300",
              )}
            >
              {active ? "Visível" : "Oculto"}
            </span>
          </div>

          <div
            className={cn(
              "relative mt-4 overflow-hidden rounded-2xl border border-gold/20 bg-gradient-to-br from-surface/85 via-midnight/85 to-night p-4",
              !active && "opacity-55",
            )}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-gold/10 blur-2xl"
            />
            <p className="relative inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">
              <Flame className="h-3 w-3" aria-hidden="true" />
              Lendo agora
            </p>

            <div className="relative mt-4 flex gap-4">
              <div className="relative h-36 w-24 shrink-0 overflow-hidden rounded-xl border border-gold/25 bg-night shadow-gold-glow">
                <CoverImage
                  src={coverUrl || null}
                  alt={`Capa de ${previewTitle}`}
                  sizes="96px"
                />
              </div>

              <div className="min-w-0 flex-1">
                <p className="line-clamp-3 font-serif text-lg leading-snug text-cream">
                  {previewTitle}
                </p>
                <p className="mt-1 line-clamp-2 text-xs text-muted">
                  {previewAuthor}
                </p>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-[10px] text-muted">
                    <span>Progresso</span>
                    <span className="font-semibold text-gold">
                      {previewProgress}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-night/80 ring-1 ring-inset ring-gold/15">
                    <div
                      className="h-full rounded-full bg-gold-gradient transition-[width] duration-300"
                      style={{ width: `${previewProgress}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-muted/75">
            <RefreshCw className="mt-0.5 h-3 w-3 shrink-0 text-gold/60" aria-hidden="true" />
            O cartão só aparece na home quando a opção “Exibir na página
            inicial” está ativa e há um título preenchido. A prévia acompanha os
            campos em tempo real.
          </p>
        </aside>
      </div>
    </div>
  );
}
