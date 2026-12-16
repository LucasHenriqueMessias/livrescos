import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { getPartnershipPosts } from "@/lib/firestore-queries";
import PostCard from "@/components/blog/PostCard";

export const metadata = {
  title: "Parcerias",
  description:
    "Livros recebidos em parceria com autores e editoras, com resenhas honestas e transparentes no blog Livrescos.",
};

export const dynamic = "force-dynamic";

export default async function PartnershipsPage() {
  const posts = await getPartnershipPosts();
  const whatsappUrl =
    "https://wa.me/5515981622630?text=" +
    encodeURIComponent(
      "Olá! Gostaria de conversar sobre uma parceria literária com o blog Livrescos.",
    );

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-gold"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Voltar ao início
      </Link>

      <header className="relative mt-8 overflow-hidden rounded-3xl border border-gold/20 bg-gradient-to-br from-surface/80 via-midnight/70 to-night p-6 shadow-card sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-gold/10 blur-3xl"
        />

        <div className="relative">
          <p className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Parcerias literárias
          </p>

          <h1 className="mt-5 max-w-2xl font-serif text-4xl leading-tight text-cream sm:text-5xl">
            Livros que chegaram até mim
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
            Resenhas de livros recebidos de autores e editoras parceiras. Cada
            leitura é feita com atenção e cada opinião continua sendo sincera —
            o selo de parceria existe para você saber de onde o livro veio.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-gold"
            >
              <HeartHandshake className="h-4 w-4" aria-hidden="true" />
              Quero enviar um livro (WhatsApp)
            </a>
            <a
              href="https://instagram.com/livrescos.e.livriscos"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost"
            >
              Instagram
            </a>
            <span className="chip">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              {posts.length}{" "}
              {posts.length === 1 ? "parceria publicada" : "parcerias publicadas"}
            </span>
          </div>
        </div>
      </header>

      {posts.length === 0 ? (
        <div className="glass-card mt-10 flex flex-col items-center px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-gold/25 bg-gold/10 text-gold">
            <HeartHandshake className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-2xl text-cream">
            Nenhuma parceria publicada ainda
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
            As parcerias aparecem aqui assim que as resenhas forem publicadas.
            Enquanto isso, explore as demais leituras do blog.
          </p>
          <Link href="/" className="btn-ghost mt-6">
            Ver todas as publicações
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post, index) => (
            <PostCard key={post.id} post={post} priority={index === 0} />
          ))}
        </div>
      )}

      <section className="mt-14 grid gap-4 sm:grid-cols-3">
        <div className="glass-card p-6">
          <ShieldCheck className="h-5 w-5 text-gold" aria-hidden="true" />
          <h2 className="mt-3 font-serif text-lg text-cream">
            Opinião transparente
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            O recebimento do livro não compra uma avaliação positiva. O selo
            indica apenas a origem do exemplar.
          </p>
        </div>

        <div className="glass-card p-6">
          <Sparkles className="h-5 w-5 text-gold" aria-hidden="true" />
          <h2 className="mt-3 font-serif text-lg text-cream">
            Curadoria com carinho
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Só aceito parcerias de livros que combinam com o blog e com o que
            eu realmente gostaria de ler.
          </p>
        </div>

        <div className="glass-card p-6">
          <HeartHandshake className="h-5 w-5 text-gold" aria-hidden="true" />
          <h2 className="mt-3 font-serif text-lg text-cream">
            Autores e editoras
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Para enviar um livro ou propor uma parceria, fale comigo pelo{" "}
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-gold underline hover:text-cream"
            >
              WhatsApp (+55 15 98162-2630)
            </a>{" "}
            ou pelo Instagram{" "}
            <a
              href="https://instagram.com/livrescos.e.livriscos"
              target="_blank"
              rel="noopener noreferrer"
              className="text-gold underline hover:text-cream"
            >
              @livrescos.e.livriscos
            </a>
            .
          </p>
        </div>
      </section>
    </div>
  );
}
