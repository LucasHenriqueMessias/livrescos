"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ExternalLink,
  FileText,
  Flame,
  Lightbulb,
  Loader2,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  NotebookPen,
  PenLine,
  Tags,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAdminAuth } from "@/components/admin/AdminAuthProvider";
import { cn, initials } from "@/lib/utils";

export const DASHBOARD_TABS = [
  "posts",
  "genres",
  "suggestions",
  "comments",
  "reading",
] as const;

export type DashboardTab = (typeof DASHBOARD_TABS)[number];

export function resolveDashboardTab(value: string | null | undefined): DashboardTab {
  if (value && (DASHBOARD_TABS as readonly string[]).includes(value)) {
    return value as DashboardTab;
  }

  return "posts";
}

interface NavItem {
  key: string;
  href: string;
  label: string;
  icon: LucideIcon;
}

const contentItems: NavItem[] = [
  { key: "posts", href: "/admin?tab=posts", label: "Publicações", icon: FileText },
  { key: "genres", href: "/admin?tab=genres", label: "Gêneros", icon: Tags },
  {
    key: "suggestions",
    href: "/admin?tab=suggestions",
    label: "Indicações",
    icon: Lightbulb,
  },
  {
    key: "comments",
    href: "/admin?tab=comments",
    label: "Comentários",
    icon: MessageSquare,
  },
  {
    key: "reading",
    href: "/admin?tab=reading",
    label: "Lendo atualmente",
    icon: Flame,
  },
];

const creationItems: NavItem[] = [
  {
    key: "editor-review",
    href: "/admin/editor?type=review",
    label: "Nova resenha",
    icon: PenLine,
  },
  {
    key: "editor-diary",
    href: "/admin/editor?type=diary",
    label: "Nova entrada do diário",
    icon: NotebookPen,
  },
];

function SidebarLink({
  item,
  active,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition",
        active
          ? "bg-gold/12 text-gold shadow-inner-gold ring-1 ring-inset ring-gold/25"
          : "text-muted hover:bg-gold/5 hover:text-cream",
      )}
    >
      <Icon
        className={cn(
          "h-4 w-4 shrink-0 transition",
          active ? "text-gold" : "text-muted/70 group-hover:text-gold",
        )}
        aria-hidden="true"
      />
      <span className="truncate font-medium">{item.label}</span>
    </Link>
  );
}

interface SidebarPanelProps {
  pathname: string;
  typeParam: string | null;
  activeTab: DashboardTab;
  email: string;
  loggingOut: boolean;
  logoutError: string;
  onLogout: () => void;
  onNavigate?: () => void;
}

function SidebarPanel({
  pathname,
  typeParam,
  activeTab,
  email,
  loggingOut,
  logoutError,
  onLogout,
  onNavigate,
}: SidebarPanelProps) {
  const isDashboard = pathname === "/admin";
  const isEditor = pathname.startsWith("/admin/editor");

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-gold/10 px-5">
        <Link
          href="/admin"
          onClick={onNavigate}
          className="flex items-center gap-3"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/30 bg-gold/10 text-gold">
            <Moon className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>
            <span className="block font-serif text-lg leading-none text-cream">
              Livrescos
            </span>
            <span className="mt-1 block text-[9px] font-semibold uppercase tracking-[0.24em] text-gold">
              Painel
            </span>
          </span>
        </Link>
      </div>

      <nav
        aria-label="Navegação do painel"
        className="flex-1 space-y-6 overflow-y-auto px-4 py-5"
      >
        <div>
          <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted/60">
            Conteúdo
          </p>
          <div className="space-y-1">
            {contentItems.map((item) => (
              <SidebarLink
                key={item.key}
                item={item}
                active={isDashboard && activeTab === item.key}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        </div>

        <div>
          <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted/60">
            Escrever
          </p>
          <div className="space-y-1">
            {creationItems.map((item) => {
              const isDiary = item.key === "editor-diary";
              const isReview = item.key === "editor-review";
              const editorActive =
                isEditor &&
                ((isDiary && typeParam === "diary") ||
                  (isReview && typeParam !== "diary"));

              return (
                <SidebarLink
                  key={item.key}
                  item={item}
                  active={editorActive}
                  onNavigate={onNavigate}
                />
              );
            })}
          </div>
        </div>

        <div>
          <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted/60">
            Site
          </p>
          <Link
            href="/"
            onClick={onNavigate}
            className="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted transition hover:bg-gold/5 hover:text-cream"
          >
            <ExternalLink
              className="h-4 w-4 shrink-0 text-muted/70 transition group-hover:text-gold"
              aria-hidden="true"
            />
            <span className="font-medium">Ver site público</span>
          </Link>
        </div>
      </nav>

      <div className="border-t border-gold/10 p-4">
        <div className="flex items-center gap-3 rounded-2xl border border-gold/10 bg-night/50 px-3 py-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold/25 bg-gold/10 text-xs font-semibold text-gold">
            {initials(email.split("@")[0].replace(/[._-]+/g, " ")) || "AD"}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] uppercase tracking-[0.16em] text-muted/70">
              Sessão
            </p>
            <p className="truncate text-xs font-medium text-cream" title={email}>
              {email}
            </p>
          </div>
        </div>

        {logoutError && (
          <p role="alert" className="mt-2 text-[11px] leading-relaxed text-rose-300">
            {logoutError}
          </p>
        )}

        <button
          type="button"
          onClick={onLogout}
          disabled={loggingOut}
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full border border-gold/20 px-4 py-2 text-xs font-medium text-muted transition hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loggingOut ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {loggingOut ? "Saindo…" : "Sair do painel"}
        </button>
      </div>
    </div>
  );
}

export default function AdminShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAdminAuth();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const tabParam = searchParams.get("tab");
  const typeParam = searchParams.get("type");
  const activeTab = resolveDashboardTab(tabParam);
  const isEditor = pathname.startsWith("/admin/editor");
  const isEditing = isEditor && Boolean(searchParams.get("id"));
  const searchKey = searchParams.toString();

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname, searchKey]);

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

  const email = user?.email ?? "conta administrativa";

  async function handleLogout() {
    if (loggingOut) {
      return;
    }

    setLogoutError("");
    setLoggingOut(true);

    try {
      await logout();
      router.replace("/admin/login");
      router.refresh();
    } catch (error) {
      console.error("[livrescos] Não foi possível encerrar a sessão.", error);
      setLogoutError(
        "Não foi possível sair agora. Verifique sua conexão e tente novamente.",
      );
      setLoggingOut(false);
    }
  }

  const pageTitle = isEditor
    ? isEditing
      ? "Editar publicação"
      : "Nova publicação"
    : "Painel administrativo";

  const pageEyebrow = isEditor
    ? "Editor"
    : "Administração · Livrescos";

  return (
    <div className="min-h-dvh">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-gold/10 bg-midnight/75 backdrop-blur-xl lg:block">
        <SidebarPanel
          pathname={pathname}
          typeParam={typeParam}
          activeTab={activeTab}
          email={email}
          loggingOut={loggingOut}
          logoutError={logoutError}
          onLogout={() => {
            void handleLogout();
          }}
        />
      </aside>

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-gold/10 bg-night/85 px-4 backdrop-blur-xl lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Abrir menu do painel"
          aria-expanded={mobileOpen}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-gold/20 text-cream transition hover:border-gold/50 hover:text-gold"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <Link href="/admin" className="flex items-center gap-2">
          <Moon className="h-4 w-4 text-gold" aria-hidden="true" />
          <span className="font-serif text-lg text-cream">Livrescos</span>
          <span className="rounded-full border border-gold/25 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-gold">
            Painel
          </span>
        </Link>

        <Link
          href="/admin/editor?type=review"
          aria-label="Criar nova publicação"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-gold text-night transition hover:bg-gold-soft"
        >
          <PenLine className="h-4 w-4" aria-hidden="true" />
        </Link>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-night/80 backdrop-blur-sm"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Menu do painel"
            className="absolute inset-y-0 left-0 flex w-[min(19rem,86vw)] flex-col border-r border-gold/15 bg-midnight shadow-card"
          >
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Fechar menu"
              className="absolute right-3 top-4 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border border-gold/20 text-muted transition hover:text-gold"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <SidebarPanel
              pathname={pathname}
              typeParam={typeParam}
              activeTab={activeTab}
              email={email}
              loggingOut={loggingOut}
              logoutError={logoutError}
              onLogout={() => {
                void handleLogout();
              }}
              onNavigate={() => setMobileOpen(false)}
            />
          </div>
        </div>
      )}

      <div className="lg:pl-72">
        <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-4 pb-10 pt-6 sm:px-6 lg:px-8 lg:pt-8">
          <header className="mb-6 hidden items-end justify-between gap-4 lg:flex">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-gold">
                {pageEyebrow}
              </p>
              <h1 className="mt-2 font-serif text-3xl leading-tight text-cream">
                {pageTitle}
              </h1>
            </div>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-gold/20 px-4 py-2 text-xs font-medium text-muted transition hover:border-gold/50 hover:text-gold"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              Ver site
            </Link>
          </header>

          <main id="conteudo" className="flex-1">
            {children}
          </main>

          <footer className="mt-12 border-t border-gold/10 pt-4 text-[11px] text-muted/60">
            Livrescos · espaço administrativo do blog
          </footer>
        </div>
      </div>
    </div>
  );
}
