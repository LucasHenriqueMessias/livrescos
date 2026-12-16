import type { Metadata } from "next";
import { Suspense } from "react";
import AdminLoading from "@/components/admin/AdminLoading";
import AdminDashboard from "@/components/admin/dashboard/AdminDashboard";

export const metadata: Metadata = {
  title: "Painel administrativo",
};

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<AdminLoading label="Carregando painel…" />}>
      <AdminDashboard />
    </Suspense>
  );
}
