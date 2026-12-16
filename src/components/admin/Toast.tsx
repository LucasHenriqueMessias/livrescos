"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastTone = "success" | "error" | "info";

export interface ToastMessage {
  id: number;
  tone: ToastTone;
  message: string;
}

export interface ToastController {
  toast: ToastMessage | null;
  notify: (message: string, tone?: ToastTone) => void;
  dismiss: () => void;
}

const AUTO_DISMISS_MS = 4500;

export function useToast(): ToastController {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const idRef = useRef(0);
  const timeoutRef = useRef<number | null>(null);

  const dismiss = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setToast(null);
  }, []);

  const notify = useCallback((message: string, tone: ToastTone = "success") => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
    }

    idRef.current += 1;
    setToast({ id: idRef.current, tone, message });
    timeoutRef.current = window.setTimeout(() => {
      setToast(null);
      timeoutRef.current = null;
    }, AUTO_DISMISS_MS);
  }, []);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return { toast, notify, dismiss };
}

const TONE_STYLES: Record<ToastTone, string> = {
  success: "border-emerald-400/30 bg-emerald-950/90 text-emerald-100",
  error: "border-rose-400/30 bg-rose-950/90 text-rose-100",
  info: "border-gold/30 bg-surface/95 text-cream",
};

const TONE_ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
};

interface ToastViewportProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function ToastViewport({ toast, onDismiss }: ToastViewportProps) {
  if (!toast) {
    return null;
  }

  const Icon = TONE_ICONS[toast.tone];

  return (
    <div
      role={toast.tone === "error" ? "alert" : "status"}
      aria-live={toast.tone === "error" ? "assertive" : "polite"}
      className="pointer-events-none fixed inset-x-4 bottom-5 z-[80] flex justify-center sm:inset-x-auto sm:right-6 sm:justify-end"
    >
      <div
        className={cn(
          "pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm shadow-card backdrop-blur-xl",
          TONE_STYLES[toast.tone],
        )}
      >
        <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p className="min-w-0 flex-1 leading-relaxed">{toast.message}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fechar notificação"
          className="rounded-md p-0.5 opacity-70 transition hover:opacity-100"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
