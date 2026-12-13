export type SourceSpan = {
  readonly start: number;
  readonly end: number;
};

export type TextInline = {
  readonly type: "text";
  readonly text: string;
  readonly source: SourceSpan;
};

export type RubyInline = {
  readonly type: "ruby";
  readonly base: string;
  readonly reading: string;
  readonly source: SourceSpan;
};

export type Inline = TextInline | RubyInline;

export type Paragraph = {
  readonly id: string | null;
  readonly inlines: readonly Inline[];
  readonly source: SourceSpan;
};

export type Chapter = {
  readonly id: string | null;
  readonly title: string;
  readonly paragraphs: readonly Paragraph[];
  readonly source: SourceSpan;
};

export type Document = {
  readonly chapters: readonly Chapter[];
};

export type Diagnostic = {
  readonly severity: "warning" | "error";
  readonly message: string;
  readonly span: SourceSpan;
};

export type ParseResult = {
  readonly document: Document;
  readonly diagnostics: readonly Diagnostic[];
};
