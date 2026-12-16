import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminAuthProvider } from "@/components/admin/AdminAuthProvider";
import AdminGuard from "@/components/admin/AdminGuard";
import AdminLoading from "@/components/admin/AdminLoading";
import AdminShell from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Painel administrativo",
    template: "%s | Painel Livrescos",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function ProtectedAdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AdminAuthProvider>
      <AdminGuard>
        <Suspense fallback={<AdminLoading />}>
          <AdminShell>{children}</AdminShell>
        </Suspense>
      </AdminGuard>
    </AdminAuthProvider>
  );
}
