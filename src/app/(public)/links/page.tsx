import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  BookMarked,
  BookOpen,
  Compass,
  Instagram,
  MessageSquarePlus,
  Moon,
  Music2,
  Sparkles,
  Star,
  type LucideIcon,
} from "lucide-react";
import { getPublishedPosts, getSiteSettings } from "@/lib/firestore-queries";
import { cn, normalizeInstagramHandle } from "@/lib/utils";
import type { Post, SiteSettings } from "@/types";

export const metadata: Metadata = {
  title: "Links",
  description:
    "Todos os links do Livrescos: blog, diário de leitura, parcerias, indicações e redes sociais de Livia.",
};

export const dynamic = "force-dynamic";

interface LinkButtonProps {
  href: string;
  label: string;
  hint?: string;
  icon: LucideIcon;
  external?: boolean;
  highlight?: boolean;
}

function LinkButton({
  href,
  label,
  hint,
  icon: Icon,
  external = false,
  highlight = false,
}: LinkButtonProps) {
  const className = cn(
    "group flex w-full items-center justify-between gap-3 rounded-2xl border px-5 py-4 transition duration-300",
    highlight
      ? "border-transparent bg-gold text-night shadow-gold-glow hover:bg-gold-soft"
      : "border-gold/20 bg-surface/60 text-ink backdrop-blur-md hover:border-gold/50 hover:text-gold",
  );

  const body = (
    <>
      <span className="flex items-center gap-3">
        <Icon
          aria-hidden="true"
          className={cn("h-5 w-5", highlight ? "text-night" : "text-gold")}
        />
        <span className="flex flex-col text-left">
          <span className="text-sm font-semibold">{label}</span>
          {hint && (
            <span
              className={cn(
                "mt-0.5 text-[11px] font-normal",
                highlight ? "text-night/70" : "text-muted",
              )}
            >
              {hint}
            </span>
          )}
        </span>
      </span>

      <ArrowUpRight
        aria-hidden="true"
        className={cn(
          "h-4 w-4 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5",
          highlight ? "text-night/70" : "text-muted",
        )}
      />
    </>
  );

  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
      >
        {body}
      </a>
    );
  }

  return (
    <Link href={href} className={className}>
      {body}
    </Link>
  );
}

function socialUrl(
  value: string | undefined,
  base: string,
  fallback: string,
): string {
  const trimmed = value?.trim();

  if (!trimmed) {
    return fallback;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+\//i.test(trimmed)) {
    return `https://${trimmed}`;
  }

  return `${base}${trimmed.replace(/^@/, "")}`;
}

export default async function LinksPage() {
  let settings: SiteSettings | null = null;
  let latestPosts: Post[] = [];

  try {
    [settings, latestPosts] = await Promise.all([
      getSiteSettings(),
      getPublishedPosts(3),
    ]);
  } catch (error) {
    console.error("[livrescos] Não foi possível carregar a página de links.", error);
  }

  const socialLinks = settings?.socialLinks;
  const instagramHandle = normalizeInstagramHandle(
    socialLinks?.instagram || "livrescos",
  );

  const mainLinks: LinkButtonProps[] = [
    {
      href: "https://wa.me/5515981622630?text=" + encodeURIComponent("Olá! Gostaria de conversar sobre uma parceria literária com o blog Livrescos."),
      label: "Quero fazer uma Parceria (WhatsApp)",
      hint: "Autores e editoras · Fale direto comigo",
      icon: Sparkles,
      external: true,
      highlight: true,
    },
    {
      href: "/",
      label: "Ler o blog",
      hint: "Resenhas, diário e novidades",
      icon: BookOpen,
    },
    {
      href: "/diario",
      label: "Diário de leitura",
      hint: "Bastidores e metas literárias",
      icon: Compass,
    },
    {
      href: "/parcerias",
      label: "Ver parcerias publicadas",
      hint: "Livros recebidos e avaliações",
      icon: BookMarked,
    },
    {
      href: "/indique",
      label: "Indique um livro",
      hint: "Sua sugestão pode virar resenha",
      icon: MessageSquarePlus,
    },
  ];

  const socials: LinkButtonProps[] = [
    {
      href: "https://instagram.com/livrescos.e.livriscos",
      label: "Instagram",
      hint: "@livrescos.e.livriscos",
      icon: Instagram,
      external: true,
    },
  ];

  if (socialLinks?.goodreads) {
    socials.push({
      href: socialUrl(socialLinks.goodreads, "https://goodreads.com/", ""),
      label: "Goodreads",
      icon: Star,
      external: true,
    });
  }

  if (socialLinks?.skoob) {
    socials.push({
      href: socialUrl(socialLinks.skoob, "https://skoob.com.br/", ""),
      label: "Skoob",
      icon: BookMarked,
      external: true,
    });
  }

  if (socialLinks?.tiktok) {
    socials.push({
      href: socialUrl(socialLinks.tiktok, "https://tiktok.com/@", ""),
      label: "TikTok",
      icon: Music2,
      external: true,
    });
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-center px-4 py-14 sm:py-20">
      <div className="relative mb-6">
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-gold/25 blur-xl"
        />
        <div className="relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-2 border-gold/60 bg-gradient-to-br from-surface to-night shadow-gold-glow">
          <span className="gold-text font-serif text-5xl font-semibold">L</span>
          <span className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border border-gold/40 bg-night text-gold">
            <Moon className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
      </div>

      <h1 className="font-serif text-3xl text-cream">Livrescos</h1>
      <p className="mt-1 text-xs font-medium uppercase tracking-[0.24em] text-gold">
        Blog literário
      </p>
      <p className="mt-4 max-w-sm text-center text-sm leading-relaxed text-muted">
        Resenhas honestas, diário de leitura e parcerias literárias. Um refúgio
        para quem lê com o coração.
      </p>

      <div className="mt-9 w-full space-y-3">
        {mainLinks.map((link) => (
          <LinkButton key={link.href} {...link} />
        ))}
      </div>

      {latestPosts.length > 0 && (
        <section className="mt-10 w-full">
          <h2 className="px-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-muted">
            Últimas do blog
          </h2>

          <ul className="mt-3 space-y-2">
            {latestPosts.map((post) => (
              <li key={post.id}>
                <Link
                  href={`/post/${post.slug}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-gold/10 bg-surface/40 px-4 py-3 transition hover:border-gold/30 hover:bg-surface/70"
                >
                  <span className="line-clamp-1 text-sm text-cream">
                    {post.title}
                  </span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 shrink-0 text-gold/70"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-8 flex w-full flex-wrap justify-center gap-2">
        {socials.map((social) => {
          const Icon = social.icon;

          return (
            <a
              key={social.label}
              href={social.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-gold/20 bg-surface/50 px-3.5 py-2 text-xs font-medium text-muted transition hover:border-gold/50 hover:text-gold"
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {social.label}
            </a>
          );
        })}
      </div>

      <a
        href="https://instagram.com/livrescos.e.livriscos"
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 text-xs text-muted transition hover:text-gold"
      >
        Acompanhe no Instagram (@livrescos.e.livriscos) →
      </a>

      <p className="mt-12 text-center text-[11px] text-muted/60">
        © {new Date().getFullYear()} Livrescos · Feito sob as estrelas
      </p>
    </div>
  );
}
