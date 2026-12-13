import type { Document } from "./ast.js";

const ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyz";

export function assignMissingIds(document: Document): Document {
  return {
    chapters: document.chapters.map((chapter) => ({
      ...chapter,
      id: chapter.id ?? createId("c"),
      paragraphs: chapter.paragraphs.map((paragraph) => ({
        ...paragraph,
        id: paragraph.id ?? createId("p"),
      })),
    })),
  };
}

function createId(prefix: "c" | "p"): string {
  return `${prefix}_${randomSuffix(8)}`;
}

function randomSuffix(length: number): string {
  let suffix = "";
  const bytes = new Uint8Array(length);
  while (suffix.length < length) {
    randomBytes(bytes);
    for (const byte of bytes) {
      if (byte >= 252) {
        continue;
      }
      const char = ALPHABET[byte % ALPHABET.length];
      if (char === undefined) {
        continue;
      }
      suffix += char;
      if (suffix.length === length) {
        break;
      }
    }
  }
  return suffix;
}

type RandomSource = {
  getRandomValues(bytes: Uint8Array): Uint8Array;
};

function randomBytes(bytes: Uint8Array): void {
  const source = (globalThis as { crypto?: RandomSource }).crypto;
  if (source === undefined) {
    throw new Error("crypto.getRandomValues is unavailable");
  }
  source.getRandomValues(bytes);
}
