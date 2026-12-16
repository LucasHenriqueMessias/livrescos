import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Timestamp } from "firebase/firestore";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type DateLike = Timestamp | Date | null | undefined;

function toDate(value: DateLike): Date | null {
  if (!value) {
    return null;
  }

  if (value instanceof Date) {
    return value;
  }

  if (typeof value.toDate === "function") {
    return value.toDate();
  }

  return null;
}

export function formatDate(
  value: DateLike,
  options: Intl.DateTimeFormatOptions = {
    day: "2-digit",
    month: "long",
    year: "numeric",
  },
): string {
  const date = toDate(value);

  if (!date || Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("pt-BR", options).format(date);
}

export function formatDateTime(value: DateLike): string {
  const date = toDate(value);

  if (!date || Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/** Remove tags HTML e entidades básicas, devolvendo texto limpo. */
export function stripHtml(html: string): string {
  return html
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function readingTime(html: string): number {
  const plainText = stripHtml(html);
  const words = plainText.length > 0 ? plainText.split(" ").length : 0;

  return Math.max(1, Math.ceil(words / 200));
}

export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isValidSlug(value: string): boolean {
  return SLUG_PATTERN.test(value);
}

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function instagramUrl(handle: string): string {
  const normalized = handle
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
    .replace(/^@/, "")
    .replace(/\/+$/, "");

  return `https://instagram.com/${normalized}`;
}

export function normalizeInstagramHandle(handle: string): string {
  return handle
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
    .replace(/^@/, "")
    .replace(/\/+$/, "");
}

const LIKED_POSTS_KEY = "livrescos:liked-posts";
const SUGGESTION_COOLDOWN_KEY = "livrescos:suggestion-cooldown-until";

export const SUGGESTION_COOLDOWN_MS = 60_000;

export function getLikedPostIds(): string[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(LIKED_POSTS_KEY);
    if (!raw) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter((value): value is string => typeof value === "string");
  } catch {
    return [];
  }
}

export function hasLikedPost(postId: string): boolean {
  return getLikedPostIds().includes(postId);
}

export function markPostAsLiked(postId: string): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    const ids = getLikedPostIds();
    if (!ids.includes(postId)) {
      ids.push(postId);
      window.localStorage.setItem(LIKED_POSTS_KEY, JSON.stringify(ids));
    }
  } catch {
    // Armazenamento indisponível (modo privado): a curtida continua valendo na sessão.
  }
}

export function getSuggestionCooldownRemaining(): number {
  if (typeof window === "undefined") {
    return 0;
  }

  try {
    const raw = window.localStorage.getItem(SUGGESTION_COOLDOWN_KEY);
    if (!raw) {
      return 0;
    }

    const until = Number(raw);
    if (!Number.isFinite(until)) {
      return 0;
    }

    return Math.max(0, until - Date.now());
  } catch {
    return 0;
  }
}

export function startSuggestionCooldown(): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(
      SUGGESTION_COOLDOWN_KEY,
      String(Date.now() + SUGGESTION_COOLDOWN_MS),
    );
  } catch {
    // Sem persistência: o formulário segue funcional, apenas sem cooldown entre recarregamentos.
  }
}

/**
 * Garante que o parâmetro `next` do login aponte para uma rota interna do
 * painel, evitando redirecionamentos para fora do site.
 */
export function sanitizeAdminNextPath(value: string | null | undefined): string {
  const fallback = "/admin";

  if (!value) {
    return fallback;
  }

  const trimmed = value.trim();

  if (
    !trimmed.startsWith("/admin") ||
    trimmed.startsWith("//") ||
    trimmed.includes("://") ||
    trimmed.includes("\\") ||
    trimmed.startsWith("/admin/login")
  ) {
    return fallback;
  }

  return trimmed;
}

export function clampPercentage(value: number | undefined): number {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return 0;
  }

  return Math.min(100, Math.max(0, Math.round(value)));
}
