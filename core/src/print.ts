import type { Document, Inline } from "./ast.js";

export function printChapterFile(document: Document): string {
  if (document.chapters.length === 0) {
    return "";
  }
  const blocks = document.chapters.map((chapter) => {
    const lines: string[] = [];
    if (chapter.id !== null) {
      lines.push(idComment(chapter.id));
    }
    lines.push(`# ${chapter.title}`);
    for (const paragraph of chapter.paragraphs) {
      lines.push("");
      if (paragraph.id !== null) {
        lines.push(idComment(paragraph.id));
      }
      lines.push(printInlines(paragraph.inlines));
    }
    return lines.join("\n");
  });
  return `${blocks.join("\n\n")}\n`;
}

function idComment(id: string): string {
  return `<!-- cranov:id=${id} -->`;
}

function printInlines(inlines: readonly Inline[]): string {
  return inlines
    .map((inline) =>
      inline.type === "text"
        ? inline.text
        : printRuby(inline.base, inline.reading),
    )
    .join("");
}

function printRuby(base: string, reading: string): string {
  if (isImplicitBase(base)) {
    return `${base}《${reading}》`;
  }
  return `｜${base}《${reading}》`;
}

function isImplicitBase(base: string): boolean {
  if (base.length === 0) {
    return false;
  }
  for (let index = 0; index < base.length;) {
    const codePoint = base.codePointAt(index);
    if (codePoint === undefined) {
      return false;
    }
    const ch = String.fromCodePoint(codePoint);
    if (!isBaseChar(ch)) {
      return false;
    }
    index += ch.length;
  }
  return true;
}

function isBaseChar(ch: string): boolean {
  return ch === "々" || ch === "〆" || /^\p{Script=Han}$/u.test(ch);
}
