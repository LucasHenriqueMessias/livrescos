"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import LinkExtension from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import {
  AlertCircle,
  Bold,
  Eye,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Pencil,
  Quote,
  Redo2,
  Undo2,
  Unlink,
} from "lucide-react";
import { cn, readingTime, stripHtml } from "@/lib/utils";

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  error?: string;
}

interface ToolbarButtonProps {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

function ToolbarButton({
  label,
  active = false,
  disabled = false,
  onClick,
  children,
}: ToolbarButtonProps) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-gold/10 hover:text-gold disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-muted",
        active && "bg-gold/15 text-gold",
      )}
    >
      {children}
    </button>
  );
}

function normalizeLink(raw: string): string | null {
  const trimmed = raw.trim();

  if (!trimmed) {
    return "";
  }

  if (/^(javascript|data|vbscript):/i.test(trimmed)) {
    return null;
  }

  if (trimmed.startsWith("/") || trimmed.startsWith("#")) {
    return trimmed;
  }

  if (/^mailto:[^\s]+$/i.test(trimmed)) {
    return trimmed;
  }

  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const url = new URL(candidate);

    if (
      url.protocol === "http:" ||
      url.protocol === "https:" ||
      url.protocol === "mailto:"
    ) {
      return candidate;
    }

    return null;
  } catch {
    return null;
  }
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder = "Comece a escrever sua história…",
  error,
}: RichTextEditorProps) {
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkError, setLinkError] = useState("");
  const lastEmittedRef = useRef(value);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      LinkExtension.configure({
        openOnClick: false,
        autolink: true,
        linkOnPaste: true,
        HTMLAttributes: {
          rel: "noopener noreferrer nofollow",
          target: "_blank",
        },
      }),
      Placeholder.configure({
        placeholder,
      }),
    ],
    content: value || "",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: "tiptap prose prose-invert prose-base max-w-none px-5 py-5 focus:outline-none",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": "Conteúdo da publicação",
      },
    },
    onUpdate: ({ editor: currentEditor }) => {
      const html = currentEditor.getHTML();
      lastEmittedRef.current = html;
      onChange(html);
    },
  });

  useEffect(() => {
    if (!editor) {
      return;
    }

    if (value === lastEmittedRef.current) {
      return;
    }

    if (value === editor.getHTML()) {
      lastEmittedRef.current = value;
      return;
    }

    lastEmittedRef.current = value;
    editor.commands.setContent(value || "", false);
  }, [editor, value]);

  const plainText = useMemo(() => stripHtml(value), [value]);
  const wordCount = plainText.length > 0 ? plainText.split(/\s+/).length : 0;
  const minutes = readingTime(value);

  const isEditing = mode === "edit";
  const formattingDisabled = !editor || !isEditing;

  function openLinkPanel() {
    if (!editor) {
      return;
    }

    if (linkOpen) {
      setLinkOpen(false);
      setLinkError("");
      return;
    }

    const previous = editor.getAttributes("link").href;
    setLinkUrl(typeof previous === "string" ? previous : "");
    setLinkError("");
    setLinkOpen(true);
    setMode("edit");
  }

  function applyLink() {
    if (!editor) {
      return;
    }

    const normalized = normalizeLink(linkUrl);

    if (normalized === null) {
      setLinkError("Informe um endereço válido (https://, mailto: ou /caminho).");
      return;
    }

    if (normalized === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    } else {
      editor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: normalized })
        .run();
    }

    setLinkOpen(false);
    setLinkError("");
  }

  function removeLink() {
    if (!editor) {
      return;
    }

    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    setLinkOpen(false);
    setLinkError("");
  }

  const canUndo = Boolean(editor && editor.can().chain().undo().run());
  const canRedo = Boolean(editor && editor.can().chain().redo().run());

  return (
    <div className="space-y-2">
      <div
        className={cn(
          "overflow-hidden rounded-2xl border bg-night/60 transition focus-within:border-gold/60",
          error ? "border-rose-400/50" : "border-gold/20",
        )}
      >
        <div
          role="toolbar"
          aria-label="Barra de ferramentas do editor"
          className="flex flex-wrap items-center gap-1 border-b border-gold/10 bg-surface/50 px-3 py-2"
        >
          <ToolbarButton
            label="Negrito"
            active={Boolean(editor?.isActive("bold"))}
            disabled={formattingDisabled}
            onClick={() => editor?.chain().focus().toggleBold().run()}
          >
            <Bold className="h-4 w-4" aria-hidden="true" />
          </ToolbarButton>
          <ToolbarButton
            label="Itálico"
            active={Boolean(editor?.isActive("italic"))}
            disabled={formattingDisabled}
            onClick={() => editor?.chain().focus().toggleItalic().run()}
          >
            <Italic className="h-4 w-4" aria-hidden="true" />
          </ToolbarButton>

          <span className="mx-1 h-5 w-px bg-gold/10" aria-hidden="true" />

          <ToolbarButton
            label="Título nível 2"
            active={Boolean(editor?.isActive("heading", { level: 2 }))}
            disabled={formattingDisabled}
            onClick={() =>
              editor?.chain().focus().toggleHeading({ level: 2 }).run()
            }
          >
            <Heading2 className="h-4 w-4" aria-hidden="true" />
          </ToolbarButton>
          <ToolbarButton
            label="Título nível 3"
            active={Boolean(editor?.isActive("heading", { level: 3 }))}
            disabled={formattingDisabled}
            onClick={() =>
              editor?.chain().focus().toggleHeading({ level: 3 }).run()
            }
          >
            <Heading3 className="h-4 w-4" aria-hidden="true" />
          </ToolbarButton>

          <span className="mx-1 h-5 w-px bg-gold/10" aria-hidden="true" />

          <ToolbarButton
            label="Lista com marcadores"
            active={Boolean(editor?.isActive("bulletList"))}
            disabled={formattingDisabled}
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
          >
            <List className="h-4 w-4" aria-hidden="true" />
          </ToolbarButton>
          <ToolbarButton
            label="Lista numerada"
            active={Boolean(editor?.isActive("orderedList"))}
            disabled={formattingDisabled}
            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          >
            <ListOrdered className="h-4 w-4" aria-hidden="true" />
          </ToolbarButton>
          <ToolbarButton
            label="Citação"
            active={Boolean(editor?.isActive("blockquote"))}
            disabled={formattingDisabled}
            onClick={() => editor?.chain().focus().toggleBlockquote().run()}
          >
            <Quote className="h-4 w-4" aria-hidden="true" />
          </ToolbarButton>
          <ToolbarButton
            label="Linha divisória"
            disabled={formattingDisabled}
            onClick={() => editor?.chain().focus().setHorizontalRule().run()}
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </ToolbarButton>

          <span className="mx-1 h-5 w-px bg-gold/10" aria-hidden="true" />

          <ToolbarButton
            label="Inserir ou editar link"
            active={linkOpen || Boolean(editor?.isActive("link"))}
            disabled={formattingDisabled}
            onClick={openLinkPanel}
          >
            <Link2 className="h-4 w-4" aria-hidden="true" />
          </ToolbarButton>
          <ToolbarButton
            label="Remover link"
            disabled={formattingDisabled || !editor?.isActive("link")}
            onClick={removeLink}
          >
            <Unlink className="h-4 w-4" aria-hidden="true" />
          </ToolbarButton>

          <span className="mx-1 h-5 w-px bg-gold/10" aria-hidden="true" />

          <ToolbarButton
            label="Desfazer"
            disabled={formattingDisabled || !canUndo}
            onClick={() => editor?.chain().focus().undo().run()}
          >
            <Undo2 className="h-4 w-4" aria-hidden="true" />
          </ToolbarButton>
          <ToolbarButton
            label="Refazer"
            disabled={formattingDisabled || !canRedo}
            onClick={() => editor?.chain().focus().redo().run()}
          >
            <Redo2 className="h-4 w-4" aria-hidden="true" />
          </ToolbarButton>

          <div className="ml-auto flex items-center gap-1 rounded-full border border-gold/15 bg-night/50 p-0.5">
            <button
              type="button"
              onClick={() => setMode("edit")}
              aria-pressed={isEditing}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition",
                isEditing
                  ? "bg-gold/15 text-gold"
                  : "text-muted hover:text-cream",
              )}
            >
              <Pencil className="h-3 w-3" aria-hidden="true" />
              Editar
            </button>
            <button
              type="button"
              onClick={() => setMode("preview")}
              aria-pressed={!isEditing}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition",
                !isEditing
                  ? "bg-gold/15 text-gold"
                  : "text-muted hover:text-cream",
              )}
            >
              <Eye className="h-3 w-3" aria-hidden="true" />
              Prévia
            </button>
          </div>
        </div>

        {linkOpen && (
          <div className="border-b border-gold/10 bg-night/50 px-4 py-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <label htmlFor="editor-link-url" className="sr-only">
                Endereço do link
              </label>
              <input
                id="editor-link-url"
                type="text"
                value={linkUrl}
                onChange={(event) => {
                  setLinkUrl(event.target.value);
                  setLinkError("");
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    applyLink();
                  }
                  if (event.key === "Escape") {
                    setLinkOpen(false);
                    setLinkError("");
                  }
                }}
                placeholder="https://exemplo.com ou /post/..."
                className="field flex-1 py-2 text-xs"
                autoFocus
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={applyLink}
                  className="inline-flex items-center justify-center rounded-full bg-gold px-4 py-2 text-xs font-semibold text-night transition hover:bg-gold-soft"
                >
                  Aplicar link
                </button>
                {editor?.isActive("link") && (
                  <button
                    type="button"
                    onClick={removeLink}
                    className="inline-flex items-center justify-center rounded-full border border-gold/25 px-3.5 py-2 text-xs font-medium text-muted transition hover:border-gold/50 hover:text-gold"
                  >
                    Remover
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setLinkOpen(false);
                    setLinkError("");
                  }}
                  className="inline-flex items-center justify-center rounded-full px-3 py-2 text-xs font-medium text-muted transition hover:text-cream"
                >
                  Cancelar
                </button>
              </div>
            </div>
            {linkError && (
              <p role="alert" className="mt-2 text-xs text-rose-300">
                {linkError}
              </p>
            )}
          </div>
        )}

        <div className={cn(isEditing ? "block" : "hidden")}>
          <EditorContent editor={editor} />
        </div>

        {!isEditing && (
          <div className="min-h-[340px]">
            {plainText.length > 0 ? (
              <div
                className="prose prose-invert prose-base max-w-none px-5 py-5"
                dangerouslySetInnerHTML={{ __html: value }}
              />
            ) : (
              <p className="px-5 py-8 text-sm italic text-muted">
                Nada para pré-visualizar ainda. Escreva algo no modo de edição.
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gold/10 bg-surface/30 px-4 py-2.5 text-[11px] text-muted/80">
          <span>
            {wordCount} {wordCount === 1 ? "palavra" : "palavras"} · {minutes}{" "}
            min de leitura
          </span>
          <span className="hidden sm:inline">
            O conteúdo é salvo com a formatação acima.
          </span>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-950/35 px-3.5 py-2.5 text-xs leading-relaxed text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}
