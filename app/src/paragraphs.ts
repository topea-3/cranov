import {
  assignMissingIds,
  parseChapterFile,
  printChapterFile,
} from "@cranov/core";

export type LocatedParagraph = {
  id: string | null;
  index: number;
  start: number;
  end: number;
  chapterPath: string;
};

export function paragraphIndexAt(source: string, cursor: number): number {
  let index = 0;
  let found = 0;
  for (const chapter of parseChapterFile(source).document.chapters) {
    for (const paragraph of chapter.paragraphs) {
      if (cursor >= paragraph.source.start && cursor <= paragraph.source.end) {
        return index;
      }
      if (paragraph.source.start <= cursor) {
        found = index;
      }
      index += 1;
    }
  }
  return found;
}

export function paragraphStart(source: string, index: number): number | null {
  let current = 0;
  for (const chapter of parseChapterFile(source).document.chapters) {
    for (const paragraph of chapter.paragraphs) {
      if (current === index) {
        return paragraph.source.start;
      }
      current += 1;
    }
  }
  return null;
}

export function paragraphIdAt(source: string, index: number): string | null {
  let current = 0;
  for (const chapter of parseChapterFile(source).document.chapters) {
    for (const paragraph of chapter.paragraphs) {
      if (current === index) {
        return paragraph.id;
      }
      current += 1;
    }
  }
  return null;
}

export function ensureParagraphIds(source: string): string {
  const parsed = parseChapterFile(source);
  const withIds = assignMissingIds(parsed.document);
  return printChapterFile(withIds);
}

export function collectParagraphs(
  chapters: readonly { path: string; draft: string }[],
): LocatedParagraph[] {
  const located: LocatedParagraph[] = [];
  for (const chapter of chapters) {
    let index = 0;
    for (const node of parseChapterFile(chapter.draft).document.chapters) {
      for (const paragraph of node.paragraphs) {
        located.push({
          id: paragraph.id,
          index,
          start: paragraph.source.start,
          end: paragraph.source.end,
          chapterPath: chapter.path,
        });
        index += 1;
      }
    }
  }
  return located;
}

export function findParagraphById(
  chapters: readonly { path: string; draft: string }[],
  paragraphId: string,
): LocatedParagraph | null {
  for (const paragraph of collectParagraphs(chapters)) {
    if (paragraph.id === paragraphId) {
      return paragraph;
    }
  }
  return null;
}
