"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Link2, Menu, Moon, X } from "lucide-react";
import { getGenres } from "@/lib/firestore-queries";
import type { Genre } from "@/types";
import { cn } from "@/lib/utils";

const primaryLinks = [
  { href: "/", label: "Início" },
  { href: "/parcerias", label: "Parcerias" },
  { href: "/diario", label: "Diário" },
  { href: "/indique", label: "Indique" },
];

const mobileLinks = [
  { href: "/", label: "Início" },
  { href: "/parcerias", label: "Parcerias" },
  { href: "/diario", label: "Diário" },
  { href: "/indique", label: "Indique" },
];

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [genresOpen, setGenresOpen] = useState(false);
  const [genres, setGenres] = useState<Genre[] | null>(null);
  const [genresFailed, setGenresFailed] = useState(false);
  const genresRequested = useRef(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const loadGenres = useCallback(async () => {
    if (genresRequested.current) {
      return;
    }

    genresRequested.current = true;

    try {
      const result = await getGenres();
      setGenres(result);
    } catch (error) {
      console.error("[livrescos] Não foi possível carregar os gêneros.", error);
      setGenresFailed(true);
      setGenres([]);
    }
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setGenresOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!genresOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setGenresOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setGenresOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [genresOpen]);

  useEffect(() => {
    if (!mobileOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen]);

  function toggleGenres() {
    const next = !genresOpen;
    setGenresOpen(next);

    if (next) {
      void loadGenres();
    }
  }

  function toggleMobile() {
    const next = !mobileOpen;
    setMobileOpen(next);

    if (next) {
      void loadGenres();
    }
  }

  const genresActive = pathname.startsWith("/generos");

  return (
    <header className="sticky top-0 z-40 border-b border-gold/10 bg-night/75 backdrop-blur-xl">
      <div className="mx-auto flex h-20 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="group flex items-center gap-3">
          <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold/40 bg-surface/70 text-gold shadow-gold-glow">
            <Moon className="h-5 w-5" aria-hidden="true" />
            <span
              aria-hidden="true"
              className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-cream shadow-[0_0_8px_2px_rgba(248,241,216,0.6)]"
            />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-serif text-[1.4rem] font-semibold tracking-tight text-cream transition group-hover:text-gold sm:text-2xl">
              Livrescos
            </span>
            <span className="mt-1 text-[9px] uppercase tracking-[0.3em] text-muted sm:text-[10px]">
              por Livia
            </span>
          </span>
        </Link>

        <nav
          aria-label="Navegação principal"
          className="hidden items-center gap-1 lg:flex"
        >
          <Link
            href="/"
            className={cn(
              "relative rounded-full px-3 py-2 text-sm font-medium transition",
              isRouteActive(pathname, "/")
                ? "text-gold"
                : "text-muted hover:text-cream",
            )}
          >
            Início
            {isRouteActive(pathname, "/") && (
              <span
                aria-hidden="true"
                className="absolute inset-x-3 -bottom-0.5 h-px bg-gradient-to-r from-transparent via-gold/80 to-transparent"
              />
            )}
          </Link>

          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={toggleGenres}
              aria-expanded={genresOpen}
              aria-haspopup="true"
              className={cn(
                "flex items-center gap-1 rounded-full px-3 py-2 text-sm font-medium transition",
                genresActive || genresOpen
                  ? "text-gold"
                  : "text-muted hover:text-cream",
              )}
            >
              Gêneros
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  "h-3.5 w-3.5 transition-transform duration-200",
                  genresOpen && "rotate-180",
                )}
              />
            </button>

            {genresOpen && (
              <div className="absolute left-1/2 top-full z-50 mt-3 w-72 -translate-x-1/2 rounded-2xl border border-gold/20 bg-midnight/95 p-4 shadow-card backdrop-blur-xl">
                {genres === null ? (
                  <div className="grid grid-cols-2 gap-2" aria-hidden="true">
                    {Array.from({ length: 6 }).map((_, index) => (
                      <div
                        key={index}
                        className="h-8 animate-pulse rounded-lg bg-surface/70"
                      />
                    ))}
                  </div>
                ) : genres.length === 0 ? (
                  <p className="text-sm text-muted">
                    {genresFailed
                      ? "Não foi possível carregar os gêneros agora."
                      : "Nenhum gênero cadastrado ainda."}
                  </p>
                ) : (
                  <ul className="grid grid-cols-2 gap-1">
                    {genres.slice(0, 8).map((genre) => (
                      <li key={genre.id}>
                        <Link
                          href={`/generos/${genre.slug}`}
                          className="block rounded-lg px-3 py-2 text-sm text-muted transition hover:bg-gold/10 hover:text-gold"
                        >
                          {genre.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}

                <Link
                  href="/generos"
                  className="mt-3 flex items-center justify-between border-t border-gold/10 pt-3 text-xs font-semibold uppercase tracking-[0.16em] text-gold transition hover:text-gold-soft"
                >
                  Ver todos
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            )}
          </div>

          {primaryLinks
            .filter((link) => link.href !== "/")
            .map((link) => {
              const active = isRouteActive(pathname, link.href);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "relative rounded-full px-3 py-2 text-sm font-medium transition",
                    active ? "text-gold" : "text-muted hover:text-cream",
                  )}
                >
                  {link.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-3 -bottom-0.5 h-px bg-gradient-to-r from-transparent via-gold/80 to-transparent"
                    />
                  )}
                </Link>
              );
            })}
        </nav>

        <div className="hidden items-center lg:flex">
          <Link
            href="/links"
            className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/5 px-4 py-2 text-sm font-medium text-gold transition hover:border-gold/60 hover:bg-gold/10"
          >
            <Link2 className="h-4 w-4" aria-hidden="true" />
            Links
          </Link>
        </div>

        <button
          type="button"
          onClick={toggleMobile}
          aria-expanded={mobileOpen}
          aria-controls="menu-mobile"
          aria-label={mobileOpen ? "Fechar menu" : "Abrir menu"}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-gold/20 text-ink transition hover:border-gold/40 hover:text-gold lg:hidden"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileOpen && (
        <div
          id="menu-mobile"
          className="absolute inset-x-0 top-full z-40 max-h-[calc(100dvh-5rem)] overflow-y-auto border-b border-gold/15 bg-night/95 backdrop-blur-xl lg:hidden"
        >
          <nav
            aria-label="Menu mobile"
            className="mx-auto max-w-6xl space-y-1 px-4 py-4 sm:px-6"
          >
            {mobileLinks.map((link) => {
              const active = isRouteActive(pathname, link.href);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium transition",
                    active
                      ? "bg-gold/10 text-gold"
                      : "text-ink hover:bg-surface/60",
                  )}
                >
                  {link.label}
                  <span aria-hidden="true" className="text-gold/60">
                    →
                  </span>
                </Link>
              );
            })}

            <div className="border-t border-gold/10 px-1 pt-4">
              <p className="px-3 pb-2 text-[10px] uppercase tracking-[0.24em] text-muted">
                Gêneros literários
              </p>

              {genres === null ? (
                <p className="px-3 text-xs text-muted">Carregando gêneros…</p>
              ) : genres.length === 0 ? (
                <p className="px-3 text-xs text-muted">
                  {genresFailed
                    ? "Indisponível agora. Tente novamente em instantes."
                    : "Em breve, novos gêneros."}
                </p>
              ) : (
                <div className="flex flex-wrap gap-2 px-3">
                  {genres.map((genre) => (
                    <Link
                      key={genre.id}
                      href={`/generos/${genre.slug}`}
                      onClick={() => setMobileOpen(false)}
                      className="chip transition hover:border-gold/40 hover:text-gold"
                    >
                      {genre.name}
                    </Link>
                  ))}
                </div>
              )}

              <Link
                href="/generos"
                onClick={() => setMobileOpen(false)}
                className="mt-3 block px-3 text-xs font-semibold text-gold"
              >
                Ver todos os gêneros →
              </Link>
            </div>

            <Link
              href="/links"
              onClick={() => setMobileOpen(false)}
              className="mt-2 flex items-center justify-center gap-2 rounded-xl border border-gold/30 bg-gold/5 px-4 py-3 text-sm font-semibold text-gold"
            >
              <Link2 className="h-4 w-4" aria-hidden="true" />
              Links da Livia
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
