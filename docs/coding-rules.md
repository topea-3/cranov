# コーディングルール

一般的なスタイル集は作りません。書式は Prettier の既定に任せます。ルールは、アーキテクチャの境界が崩れないために必要なものだけです。

- TypeScript は `strict` と `noUncheckedIndexedAccess`。`any` と、理由のない `ts-ignore` は使わない。
- 公開関数には戻り値の型を書く。
- 識別子は英語。用語の対応は [domain/glossary.md](domain/glossary.md) に書く。
- 診断メッセージとドメイン文書は日本語。コメントは、記法か TeX エスケープが自明でない箇所だけ。
- 原稿由来の失敗は `ParseResult` の診断で返す。例外は、呼び出し側のバグに限る。
- パーサジェネレータは入れない。スキャナは手書きの 1 パス。
- M1 の依存追加は、TOML を読むためのものに限る。追加するときは理由をコミットメッセージに書く。
- テストは Vitest。フィクスチャは `core/test/fixtures/<name>/` に `input.md`、`preview.html`、`out.tex` を置く。
- ESLint の `no-restricted-imports` で、`core` から React、Tauri、Node の fs / child_process / path を禁止する。

公開 API は `core/src/index.ts` だけから出します。
