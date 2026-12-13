import { expect, it } from "vitest";
import {
  assignMissingIds,
  parseChapterFile,
  printChapterFile,
  type Document,
} from "../src/index.js";

const ID_PATTERN = /^[cp]_[a-z0-9]{8}$/;

function bodyOf(document: Document) {
  return document.chapters.map((chapter) => ({
    id: chapter.id,
    title: chapter.title,
    paragraphs: chapter.paragraphs.map((paragraph) => ({
      id: paragraph.id,
      inlines: paragraph.inlines.map((inline) =>
        inline.type === "text"
          ? { type: "text" as const, text: inline.text }
          : {
              type: "ruby" as const,
              base: inline.base,
              reading: inline.reading,
            },
      ),
    })),
  }));
}

it("fills only missing ids and keeps existing ones", () => {
  const parsed = parseChapterFile(
    "<!-- cranov:id=c_ab12cd34 -->\n# 章\n\n本文\n",
  );
  const once = assignMissingIds(parsed.document);
  const twice = assignMissingIds(once);
  expect(once.chapters[0]?.id).toBe("c_ab12cd34");
  expect(once.chapters[0]?.paragraphs[0]?.id).toMatch(/^p_[a-z0-9]{8}$/);
  expect(twice).toEqual(once);
});

it("prints ids, implicit ruby, and explicit ruby with LF", () => {
  const source = "# 章\n\n漢字《かんじ》と人々。\n\n｜かな交じり《よみ》\n";
  const printed = printChapterFile(
    assignMissingIds(parseChapterFile(source).document),
  );
  expect(printed.includes("\r")).toBe(false);
  expect(printed).toContain("漢字《かんじ》と人々。");
  expect(printed).toContain("｜かな交じり《よみ》");
  expect(printed).toMatch(/<!-- cranov:id=c_[a-z0-9]{8} -->\n# 章\n/);
});

it("round-trips ids and inline text", () => {
  const source = "# 序\n\nあ\nい\n\n漢字《かんじ》\n\n# 破\n";
  const withIds = assignMissingIds(parseChapterFile(source).document);
  const again = parseChapterFile(printChapterFile(withIds));
  expect(again.diagnostics).toEqual([]);
  expect(bodyOf(again.document)).toEqual(bodyOf(withIds));
  for (const chapter of again.document.chapters) {
    expect(chapter.id).toMatch(ID_PATTERN);
    for (const paragraph of chapter.paragraphs) {
      expect(paragraph.id).toMatch(ID_PATTERN);
    }
  }
});

it("prints an empty document as an empty string", () => {
  expect(printChapterFile({ chapters: [] })).toBe("");
});
