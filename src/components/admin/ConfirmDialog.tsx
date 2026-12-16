"use client";

import { useEffect, useRef } from "react";
import { AlertTriangle, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  busyLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "default";
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirmar",
  busyLabel = "Processando…",
  cancelLabel = "Cancelar",
  tone = "default",
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cancelRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) {
        onCancel();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, busy, onCancel]);

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div
        aria-hidden="true"
        onClick={() => {
          if (!busy) {
            onCancel();
          }
        }}
        className="absolute inset-0 bg-night/80 backdrop-blur-sm"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className="glass-card relative z-10 w-full max-w-md border-gold/25 p-6 text-left shadow-card"
      >
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          aria-label="Fechar"
          className="absolute right-4 top-4 rounded-full p-1.5 text-muted transition hover:bg-gold/10 hover:text-gold disabled:cursor-not-allowed disabled:opacity-40"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <span
          className={cn(
            "flex h-11 w-11 items-center justify-center rounded-full border",
            tone === "danger"
              ? "border-rose-400/30 bg-rose-950/50 text-rose-300"
              : "border-gold/30 bg-gold/10 text-gold",
          )}
        >
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </span>

        <h2
          id="confirm-dialog-title"
          className="mt-4 pr-8 font-serif text-xl text-cream"
        >
          {title}
        </h2>
        <div className="mt-2 text-sm leading-relaxed text-muted">
          {description}
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="btn-ghost px-4 py-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            aria-busy={busy}
            className={cn(
              "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold transition duration-300 disabled:cursor-not-allowed disabled:opacity-60",
              tone === "danger"
                ? "bg-rose-500 text-white hover:bg-rose-400"
                : "bg-gold text-night hover:bg-gold-soft hover:shadow-gold-glow",
            )}
          >
            {busy ? busyLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
