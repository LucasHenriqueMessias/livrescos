import type { Timestamp } from "firebase/firestore";

/**
 * Coleção: posts
 * Resenhas (review) e entradas do diário (diary) compartilham o mesmo documento.
 */
export interface Post {
  id: string;
  slug: string;
  type: "review" | "diary";
  title: string;
  content: string;
  excerpt: string;
  coverImageUrl: string;

  // Campos específicos de Resenha (type === "review")
  bookTitle?: string;
  bookAuthor?: string;
  genreIds?: string[];
  rating?: number;
  isPartnership?: boolean;
  amazonAffiliateUrl?: string;

  // Campos específicos de Diário (type === "diary")
  currentBook?: string;
  readingProgress?: number;

  likesCount: number;
  commentsCount: number;
  published: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

/**
 * Payload aceito na criação/edição de posts.
 * Contadores e timestamps são controlados pela camada de persistência.
 */
export type PostInput = Omit<
  Post,
  "id" | "createdAt" | "updatedAt" | "likesCount" | "commentsCount"
> & {
  likesCount?: number;
  commentsCount?: number;
};

/** Coleção: genres */
export interface Genre {
  id: string;
  name: string;
  slug: string;
}

/** Subcoleção: posts/{postId}/comments */
export interface Comment {
  id: string;
  authorName: string;
  authorInstagram?: string;
  content: string;
  approved: boolean;
  createdAt: Timestamp;
}

/** Comentário já serializado para a UI (sem Timestamp, seguro entre server/client). */
export interface CommentView {
  id: string;
  authorName: string;
  authorInstagram?: string;
  content: string;
  createdAtLabel: string;
}

/** Comentário com o ID da publicação de origem, usado na moderação do painel. */
export interface ModerationComment extends Comment {
  postId: string;
}

/** Coleção: book_suggestions */
export interface BookSuggestion {
  id: string;
  bookTitle: string;
  bookAuthor?: string;
  genre?: string;
  suggestedBy?: string;
  reason?: string;
  status: SuggestionStatus;
  createdAt: Timestamp;
}

export type SuggestionStatus = "unread" | "planned" | "archived";

/** Documento único: settings/general */
export interface SiteSettings {
  currentlyReading: {
    active: boolean;
    bookTitle: string;
    author: string;
    coverUrl: string;
    progressPercentage: number;
  };
  socialLinks: {
    instagram: string;
    goodreads?: string;
    skoob?: string;
    tiktok?: string;
  };
}
