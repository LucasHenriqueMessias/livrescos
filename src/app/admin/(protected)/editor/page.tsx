import type { Metadata } from "next";
import PostEditor from "@/components/admin/editor/PostEditor";

export const metadata: Metadata = {
  title: "Editor",
};

interface AdminEditorPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }

  return value ?? "";
}

export default async function AdminEditorPage({
  searchParams,
}: AdminEditorPageProps) {
  const params = await searchParams;

  const id = firstParam(params.id).trim().slice(0, 120) || null;
  const typeParam = firstParam(params.type);
  const initialType = typeParam === "diary" ? "diary" : "review";
  const bookTitle = firstParam(params.bookTitle).slice(0, 140);
  const bookAuthor = firstParam(params.bookAuthor).slice(0, 120);
  const bookGenre = firstParam(params.bookGenre).slice(0, 60);

  return (
    <PostEditor
      key={
        id
          ? `edit-${id}`
          : `new-${initialType}-${bookTitle}-${bookAuthor}-${bookGenre}`
      }
      initialPostId={id}
      initialType={initialType}
      prefillBookTitle={bookTitle}
      prefillBookAuthor={bookAuthor}
      prefillBookGenre={bookGenre}
    />
  );
}
