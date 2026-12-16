import { AlertCircle, RefreshCw } from "lucide-react";

interface AdminErrorBannerProps {
  message: string;
  onRetry?: () => void;
}

export default function AdminErrorBanner({
  message,
  onRetry,
}: AdminErrorBannerProps) {
  return (
    <div
      role="alert"
      className="mb-5 flex flex-col gap-3 rounded-2xl border border-rose-400/30 bg-rose-950/35 px-4 py-3.5 text-sm text-rose-100 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="flex items-start gap-2.5 leading-relaxed">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
        {message}
      </p>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border border-rose-300/30 px-3.5 py-1.5 text-xs font-medium text-rose-100 transition hover:border-rose-300/60 hover:bg-rose-500/10"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Tentar novamente
        </button>
      )}
    </div>
  );
}
