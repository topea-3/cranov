import type { Chapter, Inline } from "../ast.js";
import type { Work } from "../work-meta.js";

export function renderTex(work: Work): string {
  const chapters = work.files.flatMap((file) => file.document.chapters);
  const lines = [
    "\\documentclass[tate,paper=a5]{jlreq}",
    "\\usepackage{luatexja-ruby}",
    "\\newcommand{\\cranovbar}{|}",
    "\\begin{document}",
    `\\title{${escapeTex(work.meta.title)}}`,
    `\\author{${escapeTex(work.meta.author)}}`,
    "\\maketitle",
  ];
  if (chapters.length > 0) {
    lines.push(chapters.map((chapter) => renderChapter(chapter)).join("\n\n"));
  }
  lines.push("\\end{document}");
  return `${lines.join("\n")}\n`;
}

function renderChapter(chapter: Chapter): string {
  const paragraphs = chapter.paragraphs
    .map((paragraph) => renderInlines(paragraph.inlines))
    .join("\n\n");
  if (paragraphs.length === 0) {
    return `\\section{${escapeTex(chapter.title)}}`;
  }
  return `\\section{${escapeTex(chapter.title)}}\n${paragraphs}`;
}

function renderInlines(inlines: readonly Inline[]): string {
  return inlines
    .map((inline) =>
      inline.type === "text"
        ? escapeTex(inline.text)
        : renderRuby(inline.base, inline.reading),
    )
    .join("");
}

function renderRuby(base: string, reading: string): string {
  return `\\ltjruby{${escapeRuby(base)}}{${escapeRuby(reading)}}`;
}

function escapeRuby(value: string): string {
  // "|" splits ruby groups inside \ltjruby, so a literal bar is emitted as a command.
  return escapeTex(value).replaceAll("|", "\\cranovbar{}");
}

function escapeTex(value: string): string {
  return value
    .replaceAll("\\", "\\textbackslash{}")
    .replaceAll("{", "\\{")
    .replaceAll("}", "\\}")
    .replaceAll("$", "\\$")
    .replaceAll("&", "\\&")
    .replaceAll("#", "\\#")
    .replaceAll("_", "\\_")
    .replaceAll("%", "\\%")
    .replaceAll("~", "\\textasciitilde{}")
    .replaceAll("^", "\\textasciicircum{}");
}
