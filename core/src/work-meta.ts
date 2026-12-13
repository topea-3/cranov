import { parse } from "smol-toml";
import type { Document } from "./ast.js";

export type WorkMeta = {
  readonly title: string;
  readonly author: string;
  readonly paper: "a5";
  readonly direction: "tate";
};

export type ChapterFile = {
  readonly path: string;
  readonly document: Document;
};

export type Work = {
  readonly meta: WorkMeta;
  readonly files: readonly ChapterFile[];
};

const DEFAULT_META: WorkMeta = {
  title: "",
  author: "",
  paper: "a5",
  direction: "tate",
};

export function parseWorkMeta(source: string): WorkMeta {
  let parsed: unknown;
  try {
    parsed = parse(source);
  } catch {
    return DEFAULT_META;
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return DEFAULT_META;
  }
  const record = parsed as Record<string, unknown>;
  return {
    title: readString(record["title"]),
    author: readString(record["author"]),
    paper: "a5",
    direction: "tate",
  };
}

function readString(value: unknown): string {
  return typeof value === "string" ? value : "";
}
