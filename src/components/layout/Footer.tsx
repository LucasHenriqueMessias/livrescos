import Link from "next/link";
import {
  BookMarked,
  Instagram,
  Music2,
  Sparkles,
  Star,
  type LucideIcon,
} from "lucide-react";
import { getSiteSettings } from "@/lib/firestore-queries";
import { normalizeInstagramHandle } from "@/lib/utils";
import type { SiteSettings } from "@/types";

function externalUrl(value: string | undefined, fallback: string, base: string): string {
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

export default async function Footer() {
  let settings: SiteSettings | null = null;

  try {
    settings = await getSiteSettings();
  } catch (error) {
    console.error("[livrescos] Não foi possível carregar as configurações do rodapé.", error);
  }

  const socialLinks = settings?.socialLinks;
  const instagramHandle = normalizeInstagramHandle(
    socialLinks?.instagram || "livrescos",
  );

  const socials: { label: string; href: string; icon: LucideIcon }[] = [
    {
      label: "Instagram",
      href: externalUrl(
        socialLinks?.instagram,
        "https://instagram.com/livrescos.e.livriscos",
        "https://instagram.com/",
      ),
      icon: Instagram,
    },
  ];

  if (socialLinks?.goodreads) {
    socials.push({
      label: "Goodreads",
      href: externalUrl(socialLinks.goodreads, "", "https://goodreads.com/"),
      icon: Star,
    });
  }

  if (socialLinks?.skoob) {
    socials.push({
      label: "Skoob",
      href: externalUrl(socialLinks.skoob, "", "https://skoob.com.br/"),
      icon: BookMarked,
    });
  }

  if (socialLinks?.tiktok) {
    socials.push({
      label: "TikTok",
      href: externalUrl(socialLinks.tiktok, "", "https://tiktok.com/@"),
      icon: Music2,
    });
  }

  return (
    <footer className="relative mt-24 border-t border-gold/10 bg-midnight/60 backdrop-blur-sm">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-24 max-w-3xl bg-[radial-gradient(ellipse_at_center,rgba(245,199,103,0.12),transparent_70%)]"
      />

      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Link href="/" className="group inline-flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/30 bg-surface/70 text-gold">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="font-serif text-2xl font-semibold text-cream transition group-hover:text-gold">
                Livrescos
              </span>
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
              Um refúgio literário para quem lê com o coração: resenhas honestas,
              diário de leitura e parcerias com autores e editoras.
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              {socials.map((social) => {
                const Icon = social.icon;

                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    className="inline-flex items-center gap-2 rounded-full border border-gold/20 bg-surface/50 px-3.5 py-2 text-xs font-medium text-muted transition hover:border-gold/50 hover:text-gold"
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    {social.label}
                  </a>
                );
              })}
            </div>
          </div>

          <nav aria-label="Explorar o blog">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.24em] text-gold">
              Explorar
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/" className="text-muted transition hover:text-cream">
                  Início
                </Link>
              </li>
              <li>
                <Link
                  href="/generos"
                  className="text-muted transition hover:text-cream"
                >
                  Gêneros literários
                </Link>
              </li>
              <li>
                <Link
                  href="/parcerias"
                  className="text-muted transition hover:text-cream"
                >
                  Parcerias
                </Link>
              </li>
              <li>
                <Link
                  href="/diario"
                  className="text-muted transition hover:text-cream"
                >
                  Diário de leitura
                </Link>
              </li>
            </ul>
          </nav>

          <nav aria-label="Participar da comunidade">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.24em] text-gold">
              Comunidade
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  href="/indique"
                  className="text-muted transition hover:text-cream"
                >
                  Indique um livro
                </Link>
              </li>
              <li>
                <Link
                  href="/links"
                  className="text-muted transition hover:text-cream"
                >
                  Todos os links
                </Link>
              </li>
              <li>
                <a
                  href={`https://ig.me/m/${instagramHandle}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted transition hover:text-cream"
                >
                  Contato para parcerias
                </a>
              </li>
              <li>
                <a
                  href={`https://instagram.com/${instagramHandle}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted transition hover:text-cream"
                >
                  @{instagramHandle}
                </a>
              </li>
            </ul>
          </nav>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-gold/10 pt-6 text-xs text-muted sm:flex-row">
          <p>
            © {new Date().getFullYear()} Livrescos. Todos os direitos reservados.
          </p>
          <p className="inline-flex items-center gap-1.5">
            Feito sob as estrelas, com muito
            <span className="text-gold" aria-hidden="true">
              ♥
            </span>
            <span className="sr-only">amor</span>
            para leitores.
          </p>
        </div>
      </div>
    </footer>
  );
}
