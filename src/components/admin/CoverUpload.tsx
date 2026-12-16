"use client";

import { useId, useRef, useState } from "react";
import { ImagePlus, Loader2, RefreshCw, Trash2 } from "lucide-react";
import CoverImage from "@/components/ui/CoverImage";
import { getFirebaseErrorMessage } from "@/lib/firebase-errors";
import {
  COVER_ACCEPT_ATTRIBUTE,
  uploadCoverImage,
  validateCoverFile,
} from "@/lib/storage";
import { cn } from "@/lib/utils";

interface CoverUploadProps {
  value: string;
  onChange: (url: string) => void;
  onUploadingChange?: (uploading: boolean) => void;
  folder?: string;
  label?: string;
  helperText?: string;
  variant?: "landscape" | "book";
  disabled?: boolean;
}

export default function CoverUpload({
  value,
  onChange,
  onUploadingChange,
  folder = "covers/posts",
  label = "Capa da publicação",
  helperText = "JPG, PNG, WebP, GIF ou AVIF · até 5 MB.",
  variant = "landscape",
  disabled = false,
}: CoverUploadProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [dragActive, setDragActive] = useState(false);

  async function processFile(file: File) {
    if (uploading || disabled) {
      return;
    }

    setError("");

    const validationError = validateCoverFile(file);

    if (validationError) {
      setError(validationError);
      return;
    }

    setUploading(true);
    setProgress(0);
    onUploadingChange?.(true);

    try {
      const result = await uploadCoverImage(file, folder, (percent) => {
        setProgress(percent);
      });
      onChange(result.url);
    } catch (uploadError) {
      console.error("[livrescos] Não foi possível enviar a imagem.", uploadError);
      setError(
        getFirebaseErrorMessage(
          uploadError,
          "Não foi possível enviar a imagem. Tente novamente.",
        ),
      );
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragActive(false);

    if (disabled || uploading) {
      return;
    }

    const file = event.dataTransfer.files?.[0];

    if (file) {
      void processFile(file);
    }
  }

  const isBusy = disabled || uploading;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted">{label}</span>
        {value && !uploading && (
          <span className="text-[10px] font-medium uppercase tracking-wider text-emerald-300/80">
            Capa definida
          </span>
        )}
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!isBusy) {
            setDragActive(true);
          }
        }}
        onDragLeave={(event) => {
          if (event.currentTarget === event.target) {
            setDragActive(false);
          }
        }}
        onDrop={handleDrop}
        className={cn(
          "relative overflow-hidden rounded-2xl border border-dashed bg-night/50 transition",
          variant === "book" ? "aspect-[3/4] w-full max-w-[220px]" : "aspect-[16/10] w-full",
          dragActive
            ? "border-gold bg-gold/5"
            : "border-gold/25 hover:border-gold/40",
          disabled && "opacity-60",
        )}
      >
        {value ? (
          <>
            <CoverImage
              src={value}
              alt="Prévia da capa"
              sizes="(max-width: 640px) 80vw, 320px"
            />
            {!isBusy && (
              <button
                type="button"
                onClick={() => {
                  setError("");
                  onChange("");
                }}
                aria-label="Remover capa"
                className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full border border-rose-300/30 bg-night/85 text-rose-200 backdrop-blur transition hover:bg-rose-500/25"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={isBusy}
            className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center text-muted transition hover:text-gold disabled:cursor-not-allowed"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-gold/25 bg-gold/10 text-gold">
              <ImagePlus className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-xs font-medium">
              {dragActive ? "Solte a imagem aqui" : "Enviar capa"}
            </span>
            <span className="text-[10px] text-muted/70">
              ou arraste uma imagem até aqui
            </span>
          </button>
        )}

        {uploading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-night/85 px-4 backdrop-blur-sm">
            <Loader2 className="h-6 w-6 animate-spin text-gold" aria-hidden="true" />
            <p className="text-xs text-cream" role="status">
              Enviando… {progress}%
            </p>
            <div className="h-1.5 w-32 overflow-hidden rounded-full bg-surface">
              <div
                className="h-full rounded-full bg-gold transition-[width] duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={COVER_ACCEPT_ATTRIBUTE}
        className="sr-only"
        disabled={isBusy}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) {
            void processFile(file);
          }
        }}
      />

      {value && !uploading && !disabled && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-full border border-gold/25 px-3 py-1.5 text-[11px] font-medium text-muted transition hover:border-gold/50 hover:text-gold"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Trocar imagem
        </button>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-rose-400/30 bg-rose-950/35 px-3 py-2 text-xs leading-relaxed text-rose-200"
        >
          {error}
        </p>
      )}

      {helperText && !error && (
        <p className="text-[11px] leading-relaxed text-muted/70">{helperText}</p>
      )}
    </div>
  );
}
