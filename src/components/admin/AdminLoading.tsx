import { Loader2, Moon } from "lucide-react";

interface AdminLoadingProps {
  label?: string;
}

export default function AdminLoading({
  label = "Preparando o painel…",
}: AdminLoadingProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[60vh] flex-1 flex-col items-center justify-center gap-4 px-4 text-center"
    >
      <div className="relative">
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-gold/20 blur-2xl"
        />
        <div className="moon relative scale-75" />
      </div>
      <p className="inline-flex items-center gap-2 text-sm text-muted">
        <Loader2 className="h-4 w-4 animate-spin text-gold" aria-hidden="true" />
        {label}
      </p>
      <span className="sr-only">
        <Moon aria-hidden="true" />
      </span>
    </div>
  );
}
