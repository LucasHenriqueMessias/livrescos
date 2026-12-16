"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import AdminLoading from "@/components/admin/AdminLoading";
import { useAdminAuth } from "@/components/admin/AdminAuthProvider";

/**
 * Protege as rotas do painel: aguarda a sessão do Firebase Auth e envia
 * visitantes sem login para /admin/login, preservando o destino original.
 */
export default function AdminGuard({ children }: { children: ReactNode }) {
  const { user, initializing } = useAdminAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (initializing || user) {
      return;
    }

    const target =
      typeof window !== "undefined"
        ? `${window.location.pathname}${window.location.search}`
        : pathname;

    router.replace(`/admin/login?next=${encodeURIComponent(target)}`);
  }, [initializing, user, pathname, router]);

  if (initializing) {
    return <AdminLoading label="Verificando sua sessão…" />;
  }

  if (!user) {
    return <AdminLoading label="Redirecionando para o login…" />;
  }

  return <>{children}</>;
}
