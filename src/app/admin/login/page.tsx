import type { Metadata } from "next";
import { AdminAuthProvider } from "@/components/admin/AdminAuthProvider";
import LoginForm from "@/components/admin/LoginForm";
import { sanitizeAdminNextPath } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Entrar no painel",
  description: "Acesso restrito ao painel administrativo do Livrescos.",
  robots: {
    index: false,
    follow: false,
  },
};

interface AdminLoginPageProps {
  searchParams: Promise<{ next?: string | string[] }>;
}

export default async function AdminLoginPage({
  searchParams,
}: AdminLoginPageProps) {
  const params = await searchParams;
  const rawNext = Array.isArray(params.next) ? params.next[0] : params.next;
  const nextPath = sanitizeAdminNextPath(rawNext);

  return (
    <AdminAuthProvider>
      <LoginForm nextPath={nextPath} />
    </AdminAuthProvider>
  );
}
