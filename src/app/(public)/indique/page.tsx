import type { Metadata } from "next";
import Link from "next/link";
import { Instagram, Lightbulb, Sparkles } from "lucide-react";
import SuggestionForm from "@/components/forms/SuggestionForm";

export const metadata: Metadata = {
  title: "Indique um livro",
  description:
    "Sugira um livro para ser resenhado no Livrescos. Conte o motivo da indicação e participe da curadoria do blog.",
};

export const dynamic = "force-dynamic";

const steps = [
  {
    title: "Você indica",
    description:
      "Preencha o nome do livro e, se quiser, conte por que ele merece uma resenha.",
  },
  {
    title: "Eu leio com carinho",
    description:
      "Cada sugestão entra na minha lista de análise e é lida pessoalmente.",
  },
  {
    title: "Entra no céu do blog",
    description:
      "Se o livro combinar com o momento, ele pode ganhar resenha e crédito para você.",
  },
];

export default function SuggestBookPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <header className="mx-auto max-w-2xl text-center">
        <p className="inline-flex items-center gap-2 rounded-full border border-gold/25 bg-gold/5 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Sua voz no blog
        </p>

        <h1 className="mt-5 font-serif text-4xl text-cream sm:text-5xl">
          Indique um livro
        </h1>

        <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
          Tem uma leitura que você acha que eu preciso conhecer? Me conta aqui.
          A sua indicação pode virar a próxima resenha do Livrescos.
        </p>
      </header>

      <div className="mt-10 grid gap-6 lg:grid-cols-[1.35fr_0.65fr] lg:items-start">
        <SuggestionForm />

        <aside className="space-y-4">
          <div className="glass-card p-6">
            <h2 className="font-serif text-lg text-cream">Como funciona</h2>

            <ol className="mt-4 space-y-4">
              {steps.map((step, index) => (
                <li key={step.title} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-gold/10 font-serif text-xs font-semibold text-gold"
                  >
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-cream">
                      {step.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      {step.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-3xl border border-gold/20 bg-gradient-to-br from-gold/10 via-surface/60 to-night p-6">
            <Lightbulb className="h-5 w-5 text-gold" aria-hidden="true" />
            <h2 className="mt-3 font-serif text-lg text-cream">
              Dica para a sua indicação
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Conte o que te marcou no livro: um personagem, uma frase, o clima
              da história. Isso ajuda muito na hora de escolher a próxima
              leitura.
            </p>
          </div>

          <div className="glass-card p-6">
            <Instagram className="h-5 w-5 text-gold" aria-hidden="true" />
            <h2 className="mt-3 font-serif text-lg text-cream">
              Também vale pelo direct
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Se preferir, mande a indicação pelo Instagram. Respondo todas com
              calma.
            </p>
            <a
              href="https://instagram.com/livrescos.e.livriscos"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-gold transition hover:text-gold-soft"
            >
              @livrescos.e.livriscos
              <span aria-hidden="true">→</span>
            </a>
          </div>
        </aside>
      </div>

      <p className="mt-8 text-center text-xs text-muted/70">
        Prefere ver as resenhas primeiro?{" "}
        <Link href="/" className="text-gold hover:text-gold-soft">
          Voltar ao feed
        </Link>
        .
      </p>
    </div>
  );
}
