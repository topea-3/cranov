import { parseChapterFile } from "@cranov/core";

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
