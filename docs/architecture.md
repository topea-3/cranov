# アーキテクチャ

依存は一方向です。`core` は文字列とデータを変換するだけです。ファイルの読み書きとプロセス起動は、M2 以降の `app` が担当します。M1 で作るパッケージは `@cranov/core` だけです。`app/` は M2 まで作りません。

```mermaid
flowchart TB
  subgraph later [M2以降]
    app[app_ReactとTauri]
  end
  subgraph m1 [M1で実装]
    parse[parseChapterFile]
    ids[assignMissingIds]
    print[printChapterFile]
    html[renderPreviewHtml]
    tex[renderTex]
    meta[parseWorkMeta]
  end
  app --> parse
  app --> ids
  app --> print
  app --> html
  app --> tex
  app --> meta
```

`core` が import してよいのは、自分のソースと、M1 で採用した TOML パーサだけです。React、Tauri、`node:fs`、`node:child_process`、`node:path` は import しません。CSS、キャンバス、LuaLaTeX の起動も `core` の外です。

公開 API は `core/src/index.ts` だけから出します。中身の配置は次で固定します。

- `core/src/ast.ts` 型
- `core/src/parse.ts` 1 ファイルの記法を AST と診断にする
- `core/src/ids.ts` 欠けている ID を足す
- `core/src/print.ts` AST を記法テキストに戻す
- `core/src/render/html.ts` プレビュー用 HTML 断片
- `core/src/render/tex.ts` 完全な LuaLaTeX 原稿
- `core/src/work-meta.ts` `cranov.toml` の文字列を読む

クラスは置きません。AST は `readonly` の値で、更新は新しい値を返します。資料（人物、プロット、場所）の型と `notes/` の読み書きは M4 まで実装しません。ここには予約として残します。

## データの単位

`core` が扱う作品は、ディスクではなく値です。

- `WorkMeta`: `title`、`author`、`paper`（初期値 `a5`）、`direction`（v1 は `tate` のみ）
- `ChapterFile`: `path`（表示用の文字列）と `Document`
- `Work`: `WorkMeta` と、並んだ `ChapterFile`
- `renderTex` は `Work` を受け取る。テストはファイルシステムを使わず、この値を渡す

1 つの `text/*.md` が 1 つの `Document` です。ファイルの中に `#` の章が複数あってもよいです。章の順番をフォルダ全体で決めるのは M2 の `app` です。

作品フォルダの形は [format/project-layout.md](format/project-layout.md) に書きます。M1 ではディレクトリを走査しません。

## AST

位置は JavaScript の文字列と同じ UTF-16 コードユニットです。あとでエディタの選択範囲と揃えられます。スパンが指す文字列は、BOM を除き改行を LF に正規化したあとの本文です。

- `Document`: 章の列
- `Chapter`: `id`（未付与なら `null`）、`title`、段落の列、`source`
- `Paragraph`: `id`、インラインの列、`source`
- `Inline`: `text`（文字列）または `ruby`（親文字 `base` と読み `reading`）
- `Diagnostic`: `warning` または `error`、日本語メッセージ、`span`
- `ParseResult`: `document` と `diagnostics`。利用者の原稿に対して例外は投げません

最初の見出しより前の本文は、題が空の章として残します。診断は warning です。空ファイルは空の `Document` で、診断はありません。

v1 の記法上の問題は warning です。`error` は予約で、パーサはまだ使いません。

記法の契約は [format/markup.md](format/markup.md) が正本です。

## レンダラの契約

HTML は断片です。章は `section[data-id]`、段落は `p[data-id]`、ルビは `ruby` と `rt` です。`id` が `null` のときは `data-id` を付けません。テキストは HTML エスケープします。スタイルは付けません。`html` 要素や `body` 要素では包みません。

TeX は `jlreq` の縦書きと `luatexja-ruby` で、題名・著者・章・本文を含む完全な原稿です。1 つのルビは 1 つの `\ltjruby` です。`|` はグループ区切りに使わせません。特殊文字のエスケープは `core/src/render/tex.ts` に閉じ、ゴールデンテストでマクロの文字列を固定します。エスケープの正確な形は実装時に luatexja の仕様で確認し、テストに書きます。

## 対象外

- 共同編集は対象外である。
- アカウントは対象外である。
- クラウド保存は対象外である。
- TeX ソースの直接編集は対象外である。
- 縦書きの直接入力は対象外である。
- 印刷所向けの完成組版は対象外である。
- 傍点と縦中横の実装は対象外である。

後で足すときはインラインの種類を AST に追加します。
