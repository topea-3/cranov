import type {
  Chapter,
  Diagnostic,
  Document,
  Inline,
  Paragraph,
  ParseResult,
  SourceSpan,
} from "./ast.js";

const ID_LINE = /^<!-- cranov:id=((c|p)_[a-z0-9]{8}) -->$/;

const MISSING_HEADING = "章見出しがありません";
const DEEP_HEADING = "第2レベル以降の見出しは段落として扱います";
const DUPLICATE_ID = "ID コメントが連続しています";
const ORPHAN_ID = "ID コメントに対応する本文がありません";
const WRONG_ID_KIND = "ID の種類が違います";
const MISSING_BASE = "ルビの親文字がありません";
const UNCLOSED_RUBY = "ルビが閉じていません";
const UNMATCHED_RUBY_END = "対応のないルビの終わりがあります";
const EMPTY_READING = "ルビの読みが空です";
const NESTED_RUBY = "ルビの入れ子は扱えません";

type SourceChar = {
  readonly ch: string;
  readonly index: number;
};

type PendingId = {
  readonly id: string;
  readonly kind: "c" | "p";
  readonly span: SourceSpan;
};

type ChapterDraft = {
  id: string | null;
  title: string;
  start: number;
  end: number;
  paragraphs: Paragraph[];
};

type RubyScan = {
  readonly kind: "ruby";
  readonly base: string;
  readonly reading: string;
  readonly from: number;
  readonly next: number;
  readonly span: SourceSpan;
};

type Scan =
  | RubyScan
  | { readonly kind: "unclosed"; readonly span: SourceSpan }
  | {
      readonly kind: "nested";
      readonly restart: number;
      readonly span: SourceSpan;
    }
  | {
      readonly kind: "no-base";
      readonly next: number;
      readonly span: SourceSpan;
    };

export function parseChapterFile(source: string): ParseResult {
  const text = normalize(source);
  const lines = splitLines(text);
  const starts = lineStarts(text, lines);
  const diagnostics: Diagnostic[] = [];
  const chapters: Chapter[] = [];

  let pending: PendingId | null = null;
  let chapter: ChapterDraft | null = null;
  let paragraphLineIndexes: number[] = [];
  let paragraphId: string | null = null;
  let warnedMissingHeading = false;

  const flushParagraph = (): void => {
    if (paragraphLineIndexes.length === 0) {
      return;
    }
    if (chapter === null) {
      return;
    }
    const chars = paragraphChars(paragraphLineIndexes, lines, starts);
    const firstLine = paragraphLineIndexes[0];
    const lastLine = paragraphLineIndexes[paragraphLineIndexes.length - 1];
    if (
      chars.length === 0 ||
      firstLine === undefined ||
      lastLine === undefined
    ) {
      paragraphLineIndexes = [];
      paragraphId = null;
      return;
    }
    const inlines = parseInlines(chars, diagnostics);
    const start = starts[firstLine] ?? 0;
    const end = (starts[lastLine] ?? 0) + (lines[lastLine]?.length ?? 0);
    chapter.paragraphs.push({
      id: paragraphId,
      inlines,
      source: { start, end },
    });
    chapter.end = end;
    paragraphLineIndexes = [];
    paragraphId = null;
  };

  const closeChapter = (): void => {
    flushParagraph();
    if (chapter === null) {
      return;
    }
    if (chapter.end < chapter.start) {
      chapter.end = chapter.start;
    }
    chapters.push({
      id: chapter.id,
      title: chapter.title,
      paragraphs: chapter.paragraphs,
      source: { start: chapter.start, end: chapter.end },
    });
    chapter = null;
  };

  const takePending = (expected: "c" | "p"): string | null => {
    if (pending === null) {
      return null;
    }
    const current = pending;
    pending = null;
    if (current.kind !== expected) {
      diagnostics.push({
        severity: "warning",
        message: WRONG_ID_KIND,
        span: current.span,
      });
      return null;
    }
    return current.id;
  };

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const line = lines[lineIndex] ?? "";
    const span = lineSpan(lineIndex, lines, starts);
    const idMatch = ID_LINE.exec(line);
    if (idMatch?.[1] && idMatch[2]) {
      if (pending !== null) {
        diagnostics.push({
          severity: "warning",
          message: DUPLICATE_ID,
          span,
        });
        continue;
      }
      pending = { id: idMatch[1], kind: idMatch[2] === "c" ? "c" : "p", span };
      continue;
    }
    if (line.trim() === "") {
      flushParagraph();
      continue;
    }
    const title = headingTitle(line);
    if (title !== null) {
      closeChapter();
      chapter = {
        id: takePending("c"),
        title,
        start: span.start,
        end: span.end,
        paragraphs: [],
      };
      continue;
    }
    if (chapter === null) {
      chapter = {
        id: null,
        title: "",
        start: span.start,
        end: span.end,
        paragraphs: [],
      };
      if (!warnedMissingHeading) {
        diagnostics.push({
          severity: "warning",
          message: MISSING_HEADING,
          span,
        });
        warnedMissingHeading = true;
      }
    }
    if (line.startsWith("##")) {
      diagnostics.push({
        severity: "warning",
        message: DEEP_HEADING,
        span,
      });
    }
    if (paragraphLineIndexes.length === 0) {
      paragraphId = takePending("p");
    }
    paragraphLineIndexes.push(lineIndex);
  }

  closeChapter();
  if (pending !== null) {
    diagnostics.push({
      severity: "warning",
      message: ORPHAN_ID,
      span: pending.span,
    });
  }

  diagnostics.sort(
    (left, right) =>
      left.span.start - right.span.start || left.span.end - right.span.end,
  );

  const document: Document = { chapters };
  return { document, diagnostics };
}

function normalize(source: string): string {
  const withoutBom = source.charCodeAt(0) === 0xfeff ? source.slice(1) : source;
  return withoutBom.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
}

function splitLines(source: string): string[] {
  const lines = source.split("\n");
  if (source.endsWith("\n")) {
    lines.pop();
  }
  return lines;
}

function lineStarts(source: string, lines: readonly string[]): number[] {
  const starts: number[] = [];
  let offset = 0;
  for (const line of lines) {
    starts.push(offset);
    offset += line.length + 1;
  }
  if (starts.length === 0 && source.length === 0) {
    return starts;
  }
  return starts;
}

function lineSpan(
  lineIndex: number,
  lines: readonly string[],
  starts: readonly number[],
): SourceSpan {
  const start = starts[lineIndex] ?? 0;
  return { start, end: start + (lines[lineIndex]?.length ?? 0) };
}

function headingTitle(line: string): string | null {
  if (!line.startsWith("# ")) {
    return null;
  }
  return line.slice(2).trimEnd();
}

function paragraphChars(
  lineIndexes: readonly number[],
  lines: readonly string[],
  starts: readonly number[],
): SourceChar[] {
  const chars: SourceChar[] = [];
  for (const lineIndex of lineIndexes) {
    const start = starts[lineIndex] ?? 0;
    const line = lines[lineIndex] ?? "";
    for (let index = 0; index < line.length;) {
      const codePoint = line.codePointAt(index);
      if (codePoint === undefined) {
        break;
      }
      const ch = String.fromCodePoint(codePoint);
      chars.push({ ch, index: start + index });
      index += ch.length;
    }
  }
  return chars;
}

function parseInlines(
  chars: readonly SourceChar[],
  diagnostics: Diagnostic[],
): Inline[] {
  const inlines: Inline[] = [];
  let textFrom = 0;
  let index = 0;

  const flushText = (until: number): void => {
    if (textFrom >= until) {
      return;
    }
    const slice = chars.slice(textFrom, until);
    const span = spanFrom(chars, textFrom, until);
    inlines.push({
      type: "text",
      text: slice.map((char) => char.ch).join(""),
      source: span,
    });
    textFrom = until;
  };

  while (index < chars.length) {
    const ch = chars[index]?.ch;
    if (ch === "｜") {
      const scan = scanExplicit(chars, index);
      if (scan.kind === "ruby") {
        flushText(scan.from);
        pushRuby(scan, inlines, diagnostics);
        index = scan.next;
        textFrom = index;
        continue;
      }
      if (scan.kind === "unclosed") {
        diagnostics.push({
          severity: "warning",
          message: UNCLOSED_RUBY,
          span: scan.span,
        });
        break;
      }
      if (scan.kind === "nested") {
        diagnostics.push({
          severity: "warning",
          message: NESTED_RUBY,
          span: scan.span,
        });
        index = scan.restart;
        continue;
      }
      diagnostics.push({
        severity: "warning",
        message: MISSING_BASE,
        span: scan.span,
      });
      index = scan.next;
      continue;
    }
    if (ch === "《") {
      const scan = scanImplicit(chars, index, textFrom);
      if (scan.kind === "ruby") {
        flushText(scan.from);
        pushRuby(scan, inlines, diagnostics);
        index = scan.next;
        textFrom = index;
        continue;
      }
      if (scan.kind === "unclosed") {
        diagnostics.push({
          severity: "warning",
          message: UNCLOSED_RUBY,
          span: scan.span,
        });
        break;
      }
      if (scan.kind === "nested") {
        diagnostics.push({
          severity: "warning",
          message: NESTED_RUBY,
          span: scan.span,
        });
        index = scan.restart;
        continue;
      }
      diagnostics.push({
        severity: "warning",
        message: MISSING_BASE,
        span: scan.span,
      });
      index = scan.next;
      continue;
    }
    if (ch === "》") {
      diagnostics.push({
        severity: "warning",
        message: UNMATCHED_RUBY_END,
        span: spanFrom(chars, index, index + 1),
      });
    }
    index += 1;
  }

  flushText(chars.length);
  return inlines;
}

function pushRuby(
  scan: RubyScan,
  inlines: Inline[],
  diagnostics: Diagnostic[],
): void {
  if (scan.reading.length === 0) {
    diagnostics.push({
      severity: "warning",
      message: EMPTY_READING,
      span: scan.span,
    });
  }
  inlines.push({
    type: "ruby",
    base: scan.base,
    reading: scan.reading,
    source: scan.span,
  });
}

function scanExplicit(chars: readonly SourceChar[], index: number): Scan {
  const open = findChar(chars, index + 1, "《");
  if (open === -1) {
    return { kind: "unclosed", span: spanFrom(chars, index, chars.length) };
  }
  const close = findChar(chars, open + 1, "》");
  if (close === -1) {
    return { kind: "unclosed", span: spanFrom(chars, index, chars.length) };
  }
  const nested = findChar(chars, open + 1, "《");
  if (nested !== -1 && nested < close) {
    return {
      kind: "nested",
      restart: nested,
      span: spanFrom(chars, index, nested + 1),
    };
  }
  if (open === index + 1) {
    return {
      kind: "no-base",
      next: close + 1,
      span: spanFrom(chars, index, close + 1),
    };
  }
  return {
    kind: "ruby",
    base: textOf(chars, index + 1, open),
    reading: textOf(chars, open + 1, close),
    from: index,
    next: close + 1,
    span: spanFrom(chars, index, close + 1),
  };
}

function scanImplicit(
  chars: readonly SourceChar[],
  index: number,
  textFrom: number,
): Scan {
  let baseStart = index;
  while (baseStart > textFrom) {
    const previous = chars[baseStart - 1];
    if (previous === undefined || !isBaseChar(previous.ch)) {
      break;
    }
    baseStart -= 1;
  }
  if (baseStart === index) {
    return {
      kind: "no-base",
      next: index + 1,
      span: spanFrom(chars, index, index + 1),
    };
  }
  const close = findChar(chars, index + 1, "》");
  if (close === -1) {
    return { kind: "unclosed", span: spanFrom(chars, index, chars.length) };
  }
  const nested = findChar(chars, index + 1, "《");
  if (nested !== -1 && nested < close) {
    return {
      kind: "nested",
      restart: nested,
      span: spanFrom(chars, index, nested + 1),
    };
  }
  return {
    kind: "ruby",
    base: textOf(chars, baseStart, index),
    reading: textOf(chars, index + 1, close),
    from: baseStart,
    next: close + 1,
    span: spanFrom(chars, baseStart, close + 1),
  };
}

function findChar(
  chars: readonly SourceChar[],
  from: number,
  target: string,
): number {
  for (let index = from; index < chars.length; index += 1) {
    if (chars[index]?.ch === target) {
      return index;
    }
  }
  return -1;
}

function textOf(
  chars: readonly SourceChar[],
  from: number,
  until: number,
): string {
  return chars
    .slice(from, until)
    .map((char) => char.ch)
    .join("");
}

function spanFrom(
  chars: readonly SourceChar[],
  from: number,
  until: number,
): SourceSpan {
  const first = chars[from];
  const last = chars[until - 1];
  if (first === undefined || last === undefined) {
    throw new Error("spanFrom requires a non-empty range");
  }
  return { start: first.index, end: last.index + last.ch.length };
}

function isBaseChar(ch: string): boolean {
  return ch === "々" || ch === "〆" || /^\p{Script=Han}$/u.test(ch);
}
