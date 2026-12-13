import { expect, it } from "vitest";
import {
  parseChapterFile,
  parseWorkMeta,
  renderTex,
  type Document,
} from "../src/index.js";

it("defaults omitted work metadata to A5 vertical text", () => {
  expect(parseWorkMeta("")).toEqual({
    title: "",
    author: "",
    paper: "a5",
    direction: "tate",
  });
  expect(parseWorkMeta("not toml")).toEqual({
    title: "",
    author: "",
    paper: "a5",
    direction: "tate",
  });
});

it("reads title and author", () => {
  expect(
    parseWorkMeta(
      'title = "題"\nauthor = "著者"\npaper = "b5"\ndirection = "yoko"\n',
    ),
  ).toEqual({
    title: "題",
    author: "著者",
    paper: "a5",
    direction: "tate",
  });
});

it("renders one ltjruby per ruby and keeps a bar out of the group separator", () => {
  const document = parseChapterFile("# 章\n\n彼は漢字《かんじ》。\n").document;
  const tex = renderTex({
    meta: parseWorkMeta('title = "題 & 名"\nauthor = "著者"\n'),
    files: [{ path: "text/01.md", document }],
  });
  expect(tex).toBe(
    [
      "\\documentclass[tate,paper=a5]{jlreq}",
      "\\usepackage{luatexja-ruby}",
      "\\newcommand{\\cranovbar}{|}",
      "\\begin{document}",
      "\\title{題 \\& 名}",
      "\\author{著者}",
      "\\maketitle",
      "\\section{章}",
      "彼は\\ltjruby{漢字}{かんじ}。",
      "\\end{document}",
      "",
    ].join("\n"),
  );

  const withBar: Document = {
    chapters: [
      {
        id: null,
        title: "章",
        source: { start: 0, end: 0 },
        paragraphs: [
          {
            id: null,
            source: { start: 0, end: 0 },
            inlines: [
              {
                type: "ruby",
                base: "A|B",
                reading: "C",
                source: { start: 0, end: 0 },
              },
            ],
          },
        ],
      },
    ],
  };
  const rubyTex = renderTex({
    meta: parseWorkMeta(""),
    files: [{ path: "text/01.md", document: withBar }],
  });
  expect(rubyTex).toContain("\\ltjruby{A\\cranovbar{}B}{C}");
  expect(rubyTex).not.toMatch(/\\ltjruby\{[^}]*\|/);
});
