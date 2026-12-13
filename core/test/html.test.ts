import { expect, it } from "vitest";
import {
  parseChapterFile,
  renderPreviewHtml,
  type Document,
} from "../src/index.js";

it("renders chapters, paragraphs, and ruby without a document wrapper", () => {
  const document = parseChapterFile(
    "<!-- cranov:id=c_ab12cd34 -->\n# 章\n\n<!-- cranov:id=p_ef567890 -->\n彼は漢字《かんじ》。\n",
  ).document;
  const html = renderPreviewHtml(document);
  expect(html).toBe(
    [
      '<section data-id="c_ab12cd34">',
      "<h1>章</h1>",
      '<p data-id="p_ef567890">彼は<ruby>漢字<rt>かんじ</rt></ruby>。</p>',
      "</section>",
    ].join("\n"),
  );
  expect(html.includes("<html")).toBe(false);
  expect(html.includes("<style")).toBe(false);
  expect(html.includes("cranov:id")).toBe(false);
});

it("omits data-id when an id is missing and escapes text", () => {
  const document: Document = {
    chapters: [
      {
        id: null,
        title: "A & B",
        source: { start: 0, end: 0 },
        paragraphs: [
          {
            id: null,
            source: { start: 0, end: 0 },
            inlines: [
              {
                type: "text",
                text: `<note "x">`,
                source: { start: 0, end: 0 },
              },
            ],
          },
        ],
      },
    ],
  };
  expect(renderPreviewHtml(document)).toBe(
    [
      "<section>",
      "<h1>A &amp; B</h1>",
      "<p>&lt;note &quot;x&quot;&gt;</p>",
      "</section>",
    ].join("\n"),
  );
});
