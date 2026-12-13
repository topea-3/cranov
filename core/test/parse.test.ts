import { expect, it } from "vitest";
import { parseChapterFile, type Inline } from "../src/index.js";

function paragraphText(inlines: readonly Inline[]): string {
  return inlines
    .map((inline) =>
      inline.type === "text"
        ? inline.text
        : `${inline.base}《${inline.reading}》`,
    )
    .join("");
}

it("returns an empty document for an empty file", () => {
  const result = parseChapterFile("");
  expect(result.document.chapters).toEqual([]);
  expect(result.diagnostics).toEqual([]);
});

it("returns an empty document for a blank file", () => {
  const result = parseChapterFile("\n\n");
  expect(result.document.chapters).toEqual([]);
  expect(result.diagnostics).toEqual([]);
});

it("parses chapters and joins lines inside a paragraph", () => {
  const result = parseChapterFile("# 序\n\nあ\nい\n\nう\n\n# 破\n\nえ\n");
  expect(result.diagnostics).toEqual([]);
  expect(result.document.chapters.map((chapter) => chapter.title)).toEqual([
    "序",
    "破",
  ]);
  expect(
    result.document.chapters[0]?.paragraphs.map((paragraph) =>
      paragraphText(paragraph.inlines),
    ),
  ).toEqual(["あい", "う"]);
  expect(
    result.document.chapters[1]?.paragraphs.map((paragraph) =>
      paragraphText(paragraph.inlines),
    ),
  ).toEqual(["え"]);
});

it("parses an implicit ruby and keeps the surrounding text", () => {
  const source = "# 章\n\n彼は漢字《かんじ》と人々《ひとびと》を見た。\n";
  const result = parseChapterFile(source);
  const normalized = source.replace(/\r\n/g, "\n");
  const inlines = result.document.chapters[0]?.paragraphs[0]?.inlines ?? [];
  expect(result.diagnostics).toEqual([]);
  expect(inlines.map((inline) => inline.type)).toEqual([
    "text",
    "ruby",
    "text",
    "ruby",
    "text",
  ]);
  const ruby = inlines[1];
  expect(ruby?.type).toBe("ruby");
  if (ruby?.type === "ruby") {
    expect(ruby.base).toBe("漢字");
    expect(ruby.reading).toBe("かんじ");
    expect(normalized.slice(ruby.source.start, ruby.source.end)).toBe(
      "漢字《かんじ》",
    );
  }
});

it("parses an explicit ruby", () => {
  const source = "# 章\n\n｜かな交じり《よみ》\n";
  const result = parseChapterFile(source);
  const inline = result.document.chapters[0]?.paragraphs[0]?.inlines[0];
  expect(result.diagnostics).toEqual([]);
  expect(inline).toMatchObject({
    type: "ruby",
    base: "かな交じり",
    reading: "よみ",
  });
});

it("keeps an unclosed ruby as text and warns", () => {
  const result = parseChapterFile("# 章\n\n漢字《かんじ\n");
  const paragraph = result.document.chapters[0]?.paragraphs[0];
  expect(paragraphText(paragraph?.inlines ?? [])).toBe("漢字《かんじ");
  expect(result.diagnostics.map((diagnostic) => diagnostic.message)).toEqual([
    "ルビが閉じていません",
  ]);
});

it("warns when text appears before the first heading", () => {
  const result = parseChapterFile("前文\n\n# 本編\n\n本文\n");
  expect(result.document.chapters.map((chapter) => chapter.title)).toEqual([
    "",
    "本編",
  ]);
  expect(
    paragraphText(result.document.chapters[0]?.paragraphs[0]?.inlines ?? []),
  ).toBe("前文");
  expect(result.diagnostics.map((diagnostic) => diagnostic.message)).toContain(
    "章見出しがありません",
  );
});

it("treats a second-level heading as paragraph text", () => {
  const result = parseChapterFile("# 章\n\n## 節\n");
  expect(
    paragraphText(result.document.chapters[0]?.paragraphs[0]?.inlines ?? []),
  ).toBe("## 節");
  expect(result.diagnostics.map((diagnostic) => diagnostic.message)).toEqual([
    "第2レベル以降の見出しは段落として扱います",
  ]);
});

it("binds chapter and paragraph ids", () => {
  const result = parseChapterFile(
    "<!-- cranov:id=c_ab12cd34 -->\n# 章\n\n<!-- cranov:id=p_ef567890 -->\n本文\n",
  );
  expect(result.diagnostics).toEqual([]);
  expect(result.document.chapters[0]?.id).toBe("c_ab12cd34");
  expect(result.document.chapters[0]?.paragraphs[0]?.id).toBe("p_ef567890");
});
