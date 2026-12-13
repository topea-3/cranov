import type { Chapter, Document, Inline, Paragraph } from "../ast.js";

export function renderPreviewHtml(document: Document): string {
  return document.chapters.map((chapter) => renderChapter(chapter)).join("\n");
}

function renderChapter(chapter: Chapter): string {
  const paragraphs = chapter.paragraphs
    .map((paragraph) => renderParagraph(paragraph))
    .join("\n");
  const body =
    paragraphs.length > 0
      ? `\n<h1>${escapeHtml(chapter.title)}</h1>\n${paragraphs}\n`
      : `\n<h1>${escapeHtml(chapter.title)}</h1>\n`;
  return `<section${dataId(chapter.id)}>${body}</section>`;
}

function renderParagraph(paragraph: Paragraph): string {
  const inner = paragraph.inlines
    .map((inline) => renderInline(inline))
    .join("");
  return `<p${dataId(paragraph.id)}>${inner}</p>`;
}

function renderInline(inline: Inline): string {
  if (inline.type === "text") {
    return escapeHtml(inline.text);
  }
  return `<ruby>${escapeHtml(inline.base)}<rt>${escapeHtml(inline.reading)}</rt></ruby>`;
}

function dataId(id: string | null): string {
  if (id === null) {
    return "";
  }
  return ` data-id="${escapeHtml(id)}"`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
