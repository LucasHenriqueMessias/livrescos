"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  FileText,
  Flame,
  Lightbulb,
  MessageSquare,
  PenLine,
  Plus,
  Tags,
  type LucideIcon,
} from "lucide-react";
import {
  resolveDashboardTab,
  type DashboardTab,
} from "@/components/admin/AdminShell";
import { ToastViewport, useToast, type ToastTone } from "@/components/admin/Toast";
import PostsTab from "@/components/admin/dashboard/PostsTab";
import GenresTab from "@/components/admin/dashboard/GenresTab";
import SuggestionsTab from "@/components/admin/dashboard/SuggestionsTab";
import CommentsTab from "@/components/admin/dashboard/CommentsTab";
import ReadingTab from "@/components/admin/dashboard/ReadingTab";

interface TabDefinition {
  key: DashboardTab;
  label: string;
  shortLabel: string;
  description: string;
  icon: LucideIcon;
}

const TABS: TabDefinition[] = [
  {
    key: "posts",
    label: "Publicações",
    shortLabel: "Posts",
    description:
      "Gerencie resenhas e entradas do diário: publique, volte para rascunho, edite ou exclua.",
    icon: FileText,
  },
  {
    key: "genres",
    label: "Gêneros",
    shortLabel: "Gêneros",
    description:
      "Crie e edite os gêneros literários usados para organizar as publicações do blog.",
    icon: Tags,
  },
  {
    key: "suggestions",
    label: "Indicações dos leitores",
    shortLabel: "Indicações",
    description:
      "Acompanhe os livros sugeridos pelos leitores e transforme uma indicação em resenha.",
    icon: Lightbulb,
  },
  {
    key: "comments",
    label: "Moderação de comentários",
    shortLabel: "Comentários",
    description:
      "Aprove, oculte ou exclua comentários. Só os aprovados aparecem no site.",
    icon: MessageSquare,
  },
  {
    key: "reading",
    label: "Lendo atualmente",
    shortLabel: "Lendo",
    description:
      "Atualize o cartão de leitura exibido na página inicial do Livrescos.",
    icon: Flame,
  },
];

export type NotifyFn = (message: string, tone?: ToastTone) => void;

export default function AdminDashboard() {
  const searchParams = useSearchParams();
  const activeTab = resolveDashboardTab(searchParams.get("tab"));
  const { toast, notify, dismiss } = useToast();
  const activeDefinition = TABS.find((tab) => tab.key === activeTab) ?? TABS[0];

  return (
    <div>
      <section className="mb-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <p className="max-w-2xl text-sm leading-relaxed text-muted">
            {activeDefinition.description}
          </p>

          <Link
            href="/admin/editor?type=review"
            className="btn-gold shrink-0 self-start px-5 py-2.5 text-xs lg:self-auto"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nova publicação
          </Link>
        </div>

        <nav
          aria-label="Seções do painel"
          className="mt-5 flex gap-1.5 overflow-x-auto rounded-2xl border border-gold/15 bg-surface/60 p-1.5 backdrop-blur-md [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = tab.key === activeTab;

            return (
              <Link
                key={tab.key}
                href={`/admin?tab=${tab.key}`}
                scroll={false}
                aria-current={active ? "page" : undefined}
                className={
                  active
                    ? "inline-flex shrink-0 items-center gap-2 rounded-xl bg-gold/15 px-4 py-2.5 text-xs font-semibold text-gold ring-1 ring-inset ring-gold/30 transition"
                    : "inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-medium text-muted transition hover:bg-gold/5 hover:text-cream"
                }
              >
                <Icon
                  className={active ? "h-4 w-4 text-gold" : "h-4 w-4 text-muted/70"}
                  aria-hidden="true"
                />
                <span className="sm:hidden">{tab.shortLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
              </Link>
            );
          })}
        </nav>
      </section>

      {activeTab === "posts" && <PostsTab notify={notify} />}
      {activeTab === "genres" && <GenresTab notify={notify} />}
      {activeTab === "suggestions" && <SuggestionsTab notify={notify} />}
      {activeTab === "comments" && <CommentsTab notify={notify} />}
      {activeTab === "reading" && <ReadingTab notify={notify} />}

      <div className="mt-8 flex items-center justify-center gap-2 text-[11px] text-muted/60">
        <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
        Dica: use o menu lateral para alternar entre as seções a qualquer momento.
      </div>

      <ToastViewport toast={toast} onDismiss={dismiss} />
    </div>
  );
}
