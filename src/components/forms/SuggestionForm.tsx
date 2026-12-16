"use client";

import { useEffect, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Instagram,
  Send,
  Sparkles,
  User,
} from "lucide-react";
import { addBookSuggestion } from "@/lib/firestore-queries";
import {
  getSuggestionCooldownRemaining,
  startSuggestionCooldown,
  SUGGESTION_COOLDOWN_MS,
} from "@/lib/utils";

interface FormValues {
  bookTitle: string;
  bookAuthor: string;
  genre: string;
  suggestedBy: string;
  reason: string;
  website: string;
}

const emptyForm: FormValues = {
  bookTitle: "",
  bookAuthor: "",
  genre: "",
  suggestedBy: "",
  reason: "",
  website: "",
};

type FormStatus = "idle" | "sending" | "success";

export default function SuggestionForm() {
  const [form, setForm] = useState<FormValues>(emptyForm);
  const [status, setStatus] = useState<FormStatus>("idle");
  const [error, setError] = useState("");
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  useEffect(() => {
    const updateCooldown = () => {
      setCooldownSeconds(
        Math.ceil(getSuggestionCooldownRemaining() / 1000),
      );
    };

    updateCooldown();
    const interval = window.setInterval(updateCooldown, 1000);
    return () => window.clearInterval(interval);
  }, []);

  function updateField(field: keyof FormValues, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (form.website.trim().length > 0) {
      setStatus("success");
      return;
    }

    if (cooldownSeconds > 0) {
      setError(
        `Aguarde ${cooldownSeconds}s antes de enviar outra indicação.`,
      );
      return;
    }

    const bookTitle = form.bookTitle.trim();

    if (bookTitle.length < 2) {
      setError("Informe o nome do livro (mínimo 2 caracteres).");
      return;
    }

    setStatus("sending");

    try {
      await addBookSuggestion({
        bookTitle,
        bookAuthor: form.bookAuthor.trim() || undefined,
        genre: form.genre.trim() || undefined,
        suggestedBy: form.suggestedBy.trim() || undefined,
        reason: form.reason.trim() || undefined,
      });

      startSuggestionCooldown();
      setCooldownSeconds(Math.ceil(SUGGESTION_COOLDOWN_MS / 1000));
      setForm(emptyForm);
      setStatus("success");
    } catch (submitError) {
      console.error(
        "[livrescos] Não foi possível enviar a sugestão.",
        submitError,
      );
      setStatus("idle");
      setError(
        "Não foi possível enviar sua indicação agora. Tente novamente em instantes.",
      );
    }
  }

  if (status === "success") {
    return (
      <div className="glass-card flex flex-col items-center px-6 py-14 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-950/40 text-emerald-300">
          <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
        </span>

        <h2 className="mt-6 font-serif text-2xl text-cream">
          Indicação recebida!
        </h2>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
          Obrigada por confiar uma leitura a mim. Vou analisar com carinho e,
          se o livro entrar na lista, você verá por aqui.
        </p>

        <button
          type="button"
          onClick={() => setStatus("idle")}
          disabled={cooldownSeconds > 0}
          className="btn-ghost mt-7 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {cooldownSeconds > 0
            ? `Enviar outra em ${cooldownSeconds}s`
            : "Enviar outra indicação"}
        </button>

        <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-muted">
          <Sparkles className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
          Cada sugestão é lida pessoalmente.
        </p>
      </div>
    );
  }

  const isSending = status === "sending";
  const isCoolingDown = cooldownSeconds > 0;

  return (
    <form onSubmit={handleSubmit} className="glass-card space-y-5 p-6 sm:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="book-title"
            className="mb-1.5 block text-xs font-medium text-muted"
          >
            Nome do livro <span className="text-gold">*</span>
          </label>
          <div className="relative">
            <BookOpen
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted/70"
            />
            <input
              id="book-title"
              type="text"
              required
              maxLength={120}
              value={form.bookTitle}
              onChange={(event) => updateField("bookTitle", event.target.value)}
              placeholder="Ex: A Cor Púrpura"
              className="field pl-10"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="book-author"
            className="mb-1.5 block text-xs font-medium text-muted"
          >
            Autor(a){" "}
            <span className="font-normal text-muted/60">(opcional)</span>
          </label>
          <input
            id="book-author"
            type="text"
            maxLength={80}
            value={form.bookAuthor}
            onChange={(event) => updateField("bookAuthor", event.target.value)}
            placeholder="Ex: Alice Walker"
            className="field"
          />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="book-genre"
            className="mb-1.5 block text-xs font-medium text-muted"
          >
            Gênero{" "}
            <span className="font-normal text-muted/60">(opcional)</span>
          </label>
          <input
            id="book-genre"
            type="text"
            maxLength={40}
            value={form.genre}
            onChange={(event) => updateField("genre", event.target.value)}
            placeholder="Ex: Clássico, fantasia, suspense…"
            className="field"
          />
        </div>

        <div>
          <label
            htmlFor="book-suggested-by"
            className="mb-1.5 block text-xs font-medium text-muted"
          >
            Seu nome ou Instagram{" "}
            <span className="font-normal text-muted/60">(opcional)</span>
          </label>
          <div className="relative">
            <User
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted/70"
            />
            <input
              id="book-suggested-by"
              type="text"
              maxLength={60}
              value={form.suggestedBy}
              onChange={(event) =>
                updateField("suggestedBy", event.target.value)
              }
              placeholder="@seu.usuario"
              className="field pl-10"
            />
          </div>
        </div>
      </div>

      <div>
        <label
          htmlFor="book-reason"
          className="mb-1.5 block text-xs font-medium text-muted"
        >
          Por que devo ler?{" "}
          <span className="font-normal text-muted/60">(opcional)</span>
        </label>
        <textarea
          id="book-reason"
          rows={4}
          maxLength={500}
          value={form.reason}
          onChange={(event) => updateField("reason", event.target.value)}
          placeholder="Conte um pouco sobre a história e por que ela é especial para você…"
          className="field resize-y"
        />
        <div className="mt-1 text-right text-[11px] text-muted/70">
          {form.reason.length}/500
        </div>
      </div>

      <div className="hidden" aria-hidden="true">
        <label htmlFor="book-website">Website</label>
        <input
          id="book-website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={form.website}
          onChange={(event) => updateField("website", event.target.value)}
        />
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-rose-400/30 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
        >
          {error}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="inline-flex items-center gap-1.5 text-[11px] text-muted/70">
          <Instagram className="h-3.5 w-3.5" aria-hidden="true" />
          Sem spam: uma indicação a cada minuto.
        </p>

        <button
          type="submit"
          disabled={isSending || isCoolingDown}
          className="btn-gold w-full disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          {isSending
            ? "Enviando…"
            : isCoolingDown
              ? `Aguarde ${cooldownSeconds}s`
              : "Enviar indicação"}
        </button>
      </div>
    </form>
  );
}
