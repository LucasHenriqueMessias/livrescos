"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { useAdminAuth } from "@/components/admin/AdminAuthProvider";
import { auth } from "@/lib/firebase";
import { getFirebaseErrorMessage } from "@/lib/firebase-errors";

interface LoginFormProps {
  nextPath: string;
}

export default function LoginForm({ nextPath }: LoginFormProps) {
  const router = useRouter();
  const { user, initializing } = useAdminAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    if (!initializing && user) {
      router.replace(nextPath);
    }
  }, [initializing, user, nextPath, router]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting) {
      return;
    }

    setError("");
    setFeedback("");

    const cleanEmail = email.trim();

    if (!cleanEmail) {
      setError("Informe o e-mail da conta administrativa.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Informe um endereço de e-mail válido.");
      return;
    }

    if (!password) {
      setError("Informe sua senha para entrar.");
      return;
    }

    setSubmitting(true);

    try {
      await signInWithEmailAndPassword(auth, cleanEmail, password);
      router.replace(nextPath);
      router.refresh();
    } catch (signInError) {
      console.error("[livrescos] Falha no login administrativo.", signInError);
      setError(
        getFirebaseErrorMessage(
          signInError,
          "Não foi possível entrar no painel. Tente novamente.",
        ),
      );
      setSubmitting(false);
    }
  }

  async function handlePasswordReset() {
    if (resetting || submitting) {
      return;
    }

    setError("");
    setFeedback("");

    const cleanEmail = email.trim();

    if (!cleanEmail) {
      setError("Preencha o e-mail acima para receber o link de redefinição.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Informe um endereço de e-mail válido para redefinir a senha.");
      return;
    }

    setResetting(true);

    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setFeedback(
        "Enviamos um link de redefinição de senha para o e-mail informado. Confira também a caixa de spam.",
      );
    } catch (resetError) {
      console.error("[livrescos] Falha ao enviar redefinição de senha.", resetError);
      setError(
        getFirebaseErrorMessage(
          resetError,
          "Não foi possível enviar o e-mail de redefinição. Tente novamente.",
        ),
      );
    } finally {
      setResetting(false);
    }
  }

  const busy = submitting || resetting;

  return (
    <div className="relative flex min-h-dvh flex-1 items-center justify-center overflow-hidden px-4 py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-indigo-800/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-gold/10 blur-3xl"
      />

      <div className="relative w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs text-muted transition hover:text-gold"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Voltar ao site
          </Link>

          <div className="relative mt-6">
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-gold/20 blur-2xl"
            />
            <div className="moon relative scale-75" />
          </div>

          <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-gold/25 bg-gold/5 px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Área restrita
          </p>
          <h1 className="mt-4 font-serif text-3xl leading-tight text-cream sm:text-4xl">
            Painel do <span className="gold-text">Livrescos</span>
          </h1>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
            Entre com a conta administrativa para escrever resenhas, acompanhar
            o diário e moderar o carinho dos leitores.
          </p>
        </div>

        <div className="glass-card border-gold/20 p-6 shadow-card sm:p-8">
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-email"
                className="block text-xs font-medium text-muted"
              >
                E-mail
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/60"
                  aria-hidden="true"
                />
                <input
                  id="admin-email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="voce@exemplo.com"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (error) {
                      setError("");
                    }
                  }}
                  disabled={submitting}
                  aria-invalid={Boolean(error) || undefined}
                  className="field pl-11"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-medium text-muted"
                >
                  Senha
                </label>
                <button
                  type="button"
                  onClick={() => {
                    void handlePasswordReset();
                  }}
                  disabled={busy}
                  className="text-[11px] font-medium text-gold/90 transition hover:text-gold-soft disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {resetting ? "Enviando link…" : "Esqueci minha senha"}
                </button>
              </div>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/60"
                  aria-hidden="true"
                />
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Sua senha"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (error) {
                      setError("");
                    }
                  }}
                  disabled={submitting}
                  aria-invalid={Boolean(error) || undefined}
                  className="field pl-11 pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  aria-pressed={showPassword}
                  className="absolute right-3 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted transition hover:bg-gold/10 hover:text-gold"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-rose-400/30 bg-rose-950/40 px-3.5 py-2.5 text-xs leading-relaxed text-rose-200"
              >
                {error}
              </p>
            )}

            {feedback && (
              <p
                role="status"
                className="flex items-start gap-2 rounded-xl border border-emerald-400/30 bg-emerald-950/35 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-100"
              >
                <CheckCircle2
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300"
                  aria-hidden="true"
                />
                {feedback}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              aria-busy={submitting}
              className="btn-gold w-full py-3.5 text-sm disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Entrando…
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Entrar no painel
                </>
              )}
            </button>
          </form>

          <div className="mt-6 flex items-start gap-2.5 border-t border-gold/10 pt-5 text-[11px] leading-relaxed text-muted/75">
            <Moon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold/60" aria-hidden="true" />
            <p>
              O acesso é feito com o e-mail e a senha cadastrados no Firebase
              Authentication do projeto. O link de redefinição chega em alguns
              minutos.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
