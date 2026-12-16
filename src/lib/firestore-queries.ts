import {
  addDoc,
  arrayRemove,
  collection,
  collectionGroup,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  increment,
  limit as limitTo,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type {
  BookSuggestion,
  Comment,
  Genre,
  ModerationComment,
  Post,
  PostInput,
  SiteSettings,
  SuggestionStatus,
} from "@/types";

const POSTS = "posts";
const GENRES = "genres";
const SUGGESTIONS = "book_suggestions";
const SETTINGS = "settings";
const COMMENTS = "comments";

function toPost(id: string, data: DocumentData): Post {
  return { id, ...data } as Post;
}

function withoutUndefined(data: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(data).filter(([, value]) => value !== undefined),
  );
}

function readCounter(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

/* -------------------------------------------------------------------------- */
/*                                   POSTS                                    */
/* -------------------------------------------------------------------------- */

export async function getPublishedPosts(maxResults = 24): Promise<Post[]> {
  const snapshot = await getDocs(
    query(
      collection(db, POSTS),
      where("published", "==", true),
      orderBy("createdAt", "desc"),
      limitTo(maxResults),
    ),
  );

  return snapshot.docs.map((item) => toPost(item.id, item.data()));
}

export async function getPostsByType(
  type: Post["type"],
  maxResults = 24,
): Promise<Post[]> {
  const snapshot = await getDocs(
    query(
      collection(db, POSTS),
      where("published", "==", true),
      where("type", "==", type),
      orderBy("createdAt", "desc"),
      limitTo(maxResults),
    ),
  );

  return snapshot.docs.map((item) => toPost(item.id, item.data()));
}

export async function getPartnershipPosts(maxResults = 24): Promise<Post[]> {
  const snapshot = await getDocs(
    query(
      collection(db, POSTS),
      where("published", "==", true),
      where("isPartnership", "==", true),
      orderBy("createdAt", "desc"),
      limitTo(maxResults),
    ),
  );

  return snapshot.docs.map((item) => toPost(item.id, item.data()));
}

export async function getPostsByGenre(
  genreId: string,
  maxResults = 24,
): Promise<Post[]> {
  const snapshot = await getDocs(
    query(
      collection(db, POSTS),
      where("published", "==", true),
      where("genreIds", "array-contains", genreId),
      orderBy("createdAt", "desc"),
      limitTo(maxResults),
    ),
  );

  return snapshot.docs.map((item) => toPost(item.id, item.data()));
}

/** Busca pública por slug: só devolve publicações já publicadas. */
export async function getPostBySlug(slug: string): Promise<Post | null> {
  const snapshot = await getDocs(
    query(
      collection(db, POSTS),
      where("published", "==", true),
      where("slug", "==", slug),
      limitTo(1),
    ),
  );

  const item = snapshot.docs[0];
  return item ? toPost(item.id, item.data()) : null;
}

export async function getPostById(postId: string): Promise<Post | null> {
  const snapshot = await getDoc(doc(db, POSTS, postId));
  return snapshot.exists() ? toPost(snapshot.id, snapshot.data()) : null;
}

/** Painel administrativo: inclui rascunhos (published === false). */
export async function getAllPosts(maxResults = 100): Promise<Post[]> {
  const snapshot = await getDocs(
    query(collection(db, POSTS), orderBy("createdAt", "desc"), limitTo(maxResults)),
  );

  return snapshot.docs.map((item) => toPost(item.id, item.data()));
}

/** Verifica se outro documento já usa o slug informado. */
export async function isPostSlugTaken(
  slug: string,
  excludePostId?: string,
): Promise<boolean> {
  const snapshot = await getDocs(
    query(collection(db, POSTS), where("slug", "==", slug), limitTo(2)),
  );

  return snapshot.docs.some((item) => item.id !== excludePostId);
}

export async function createPost(data: PostInput): Promise<string> {
  const cleanData = withoutUndefined(data as Record<string, unknown>);

  const reference = await addDoc(collection(db, POSTS), {
    ...cleanData,
    coverImageUrl: data.coverImageUrl ?? "",
    likesCount: data.likesCount ?? 0,
    commentsCount: data.commentsCount ?? 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return reference.id;
}

/**
 * Atualiza um post. Propriedades opcionais enviadas como `undefined` são
 * removidas do documento (útil ao alternar entre Resenha e Diário).
 */
export async function updatePost(
  postId: string,
  data: Partial<PostInput>,
): Promise<void> {
  const updates: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(data)) {
    updates[key] = value === undefined ? deleteField() : value;
  }

  updates.updatedAt = serverTimestamp();

  await updateDoc(doc(db, POSTS, postId), updates);
}

/** Exclui o post e todos os comentários da subcoleção em lotes. */
export async function deletePost(postId: string): Promise<void> {
  const commentsSnapshot = await getDocs(collection(db, POSTS, postId, COMMENTS));
  const references = [
    doc(db, POSTS, postId),
    ...commentsSnapshot.docs.map((item) => item.ref),
  ];

  for (let index = 0; index < references.length; index += 450) {
    const batch = writeBatch(db);
    references.slice(index, index + 450).forEach((reference) => {
      batch.delete(reference);
    });
    await batch.commit();
  }
}

export async function incrementLike(postId: string): Promise<void> {
  await updateDoc(doc(db, POSTS, postId), { likesCount: increment(1) });
}

/* -------------------------------------------------------------------------- */
/*                                  GÊNEROS                                   */
/* -------------------------------------------------------------------------- */

export async function getGenres(): Promise<Genre[]> {
  const snapshot = await getDocs(
    query(collection(db, GENRES), orderBy("name", "asc")),
  );

  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as Genre));
}

export async function getGenreBySlug(slug: string): Promise<Genre | null> {
  const snapshot = await getDocs(
    query(collection(db, GENRES), where("slug", "==", slug), limitTo(1)),
  );

  const item = snapshot.docs[0];
  return item ? ({ id: item.id, ...item.data() } as Genre) : null;
}

/** Verifica se outro gênero já usa o slug informado. */
export async function isGenreSlugTaken(
  slug: string,
  excludeGenreId?: string,
): Promise<boolean> {
  const snapshot = await getDocs(
    query(collection(db, GENRES), where("slug", "==", slug), limitTo(2)),
  );

  return snapshot.docs.some((item) => item.id !== excludeGenreId);
}

export async function createGenre(data: Omit<Genre, "id">): Promise<string> {
  const reference = await addDoc(collection(db, GENRES), data);
  return reference.id;
}

export async function updateGenre(
  genreId: string,
  data: Partial<Omit<Genre, "id">>,
): Promise<void> {
  await updateDoc(doc(db, GENRES, genreId), data);
}

/**
 * Remove o gênero e também o desvincula de todos os posts que o utilizavam.
 */
export async function deleteGenre(genreId: string): Promise<void> {
  const postsSnapshot = await getDocs(
    query(collection(db, POSTS), where("genreIds", "array-contains", genreId)),
  );

  const references = postsSnapshot.docs.map((item) => item.ref);

  for (let index = 0; index < references.length; index += 450) {
    const batch = writeBatch(db);
    references.slice(index, index + 450).forEach((reference) => {
      batch.update(reference, {
        genreIds: arrayRemove(genreId),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  }

  await deleteDoc(doc(db, GENRES, genreId));
}

/* -------------------------------------------------------------------------- */
/*                                COMENTÁRIOS                                 */
/* -------------------------------------------------------------------------- */

export async function getApprovedComments(postId: string): Promise<Comment[]> {
  const snapshot = await getDocs(
    query(
      collection(db, POSTS, postId, COMMENTS),
      where("approved", "==", true),
      orderBy("createdAt", "desc"),
    ),
  );

  return snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  } as Comment));
}

/** Painel administrativo: inclui comentários pendentes. */
export async function getAllComments(postId: string): Promise<Comment[]> {
  const snapshot = await getDocs(
    query(collection(db, POSTS, postId, COMMENTS), orderBy("createdAt", "desc")),
  );

  return snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  } as Comment));
}

/** Painel administrativo: comentários de todos os posts, mais recentes primeiro. */
export async function getCommentsForModeration(
  maxResults = 200,
): Promise<ModerationComment[]> {
  const snapshot = await getDocs(
    query(
      collectionGroup(db, COMMENTS),
      orderBy("createdAt", "desc"),
      limitTo(maxResults),
    ),
  );

  return snapshot.docs.flatMap((item) => {
    const postId = item.ref.parent.parent?.id;

    if (!postId) {
      return [];
    }

    return [{ ...item.data(), id: item.id, postId } as ModerationComment];
  });
}

/**
 * Cria o comentário como pendente. Ele só aparece no site depois que a
 * administração aprovar (e o contador só é incrementado nesse momento).
 */
export async function addComment(
  postId: string,
  data: Omit<Comment, "id" | "createdAt" | "approved">,
): Promise<string> {
  const reference = await addDoc(collection(db, POSTS, postId, COMMENTS), {
    ...withoutUndefined(data as Record<string, unknown>),
    approved: false,
    createdAt: serverTimestamp(),
  });

  return reference.id;
}

/**
 * Aprova ou oculta um comentário mantendo o commentsCount do post coerente.
 */
export async function setCommentApproval(
  postId: string,
  commentId: string,
  approved: boolean,
): Promise<void> {
  const commentRef = doc(db, POSTS, postId, COMMENTS, commentId);
  const postRef = doc(db, POSTS, postId);

  await runTransaction(db, async (transaction) => {
    const commentSnapshot = await transaction.get(commentRef);

    if (!commentSnapshot.exists()) {
      throw new Error("Comentário não encontrado. Ele pode ter sido excluído.");
    }

    const wasApproved = Boolean(commentSnapshot.data().approved);

    if (wasApproved === approved) {
      return;
    }

    const postSnapshot = await transaction.get(postRef);

    transaction.update(commentRef, { approved });

    if (postSnapshot.exists()) {
      const current = readCounter(postSnapshot.data().commentsCount);
      transaction.update(postRef, {
        commentsCount: Math.max(0, current + (approved ? 1 : -1)),
      });
    }
  });
}

export async function approveComment(
  postId: string,
  commentId: string,
): Promise<void> {
  await setCommentApproval(postId, commentId, true);
}

/**
 * Exclui o comentário e decrementa o contador apenas se ele estava aprovado.
 */
export async function deleteComment(
  postId: string,
  commentId: string,
): Promise<void> {
  const commentRef = doc(db, POSTS, postId, COMMENTS, commentId);
  const postRef = doc(db, POSTS, postId);

  await runTransaction(db, async (transaction) => {
    const commentSnapshot = await transaction.get(commentRef);

    if (!commentSnapshot.exists()) {
      return;
    }

    const wasApproved = Boolean(commentSnapshot.data().approved);
    const postSnapshot = await transaction.get(postRef);

    transaction.delete(commentRef);

    if (wasApproved && postSnapshot.exists()) {
      const current = readCounter(postSnapshot.data().commentsCount);
      transaction.update(postRef, {
        commentsCount: Math.max(0, current - 1),
      });
    }
  });
}

/* -------------------------------------------------------------------------- */
/*                             INDICAÇÕES DE LIVROS                           */
/* -------------------------------------------------------------------------- */

export async function addBookSuggestion(
  data: Omit<BookSuggestion, "id" | "createdAt" | "status">,
): Promise<string> {
  const reference = await addDoc(collection(db, SUGGESTIONS), {
    ...withoutUndefined(data as Record<string, unknown>),
    status: "unread" satisfies SuggestionStatus,
    createdAt: serverTimestamp(),
  });

  return reference.id;
}

/** Painel administrativo. */
export async function getBookSuggestions(): Promise<BookSuggestion[]> {
  const snapshot = await getDocs(
    query(collection(db, SUGGESTIONS), orderBy("createdAt", "desc")),
  );

  return snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  } as BookSuggestion));
}

export async function updateBookSuggestionStatus(
  suggestionId: string,
  status: SuggestionStatus,
): Promise<void> {
  await updateDoc(doc(db, SUGGESTIONS, suggestionId), { status });
}

export async function deleteBookSuggestion(
  suggestionId: string,
): Promise<void> {
  await deleteDoc(doc(db, SUGGESTIONS, suggestionId));
}

/* -------------------------------------------------------------------------- */
/*                              CONFIGURAÇÕES                                  */
/* -------------------------------------------------------------------------- */

export async function getSiteSettings(): Promise<SiteSettings | null> {
  const snapshot = await getDoc(doc(db, SETTINGS, "general"));
  return snapshot.exists() ? (snapshot.data() as SiteSettings) : null;
}

export async function updateSiteSettings(
  data: Partial<SiteSettings>,
): Promise<void> {
  await setDoc(doc(db, SETTINGS, "general"), data, { merge: true });
}

export async function updateCurrentlyReading(
  reading: SiteSettings["currentlyReading"],
): Promise<void> {
  await setDoc(
    doc(db, SETTINGS, "general"),
    { currentlyReading: reading },
    { merge: true },
  );
}
