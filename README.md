# Cranov

縦書きの小説を、ルビ記法とローカルの LuaLaTeX で書くデスクトップツールです。

本文は横書きの記法で保存します。隣のプレビューは縦書きで読むための速報です。組版の正は LuaLaTeX が出す PDF です。

## 開発に必要なもの

- Node.js 22 以上
- pnpm 9（このリポジトリは `9.15.9`）
- Rust（Tauri 2）
- WebView2（Windows）
- TeX Live の LuaLaTeX（PDF を出すとき）
- このリポジトリの作業では GitHub CLI (`gh`)

## インストール

```bash
pnpm install
```

アプリを起動します。

```bash
pnpm --filter @cranov/app tauri dev
```

## 使い方

1. **作品を開く** — 「作品を開く」で作品フォルダを選びます。試しに `samples/harbor-lamp` を開けます。
2. **本文を書く** — 左の章一覧から章を選び、中央の記法エディタで書きます。右の縦書きプレビューで読みます。
3. **ルビ** — `漢字《かんじ》` か `｜かな交じり《よみ》` を使います。詳しくは [記法](docs/format/markup.md) です。
4. **保存** — 「保存」で `text/*.md` を書き戻します。
5. **PDF** — 「組版」で `build/main.tex` を書き、ローカルの LuaLaTeX を実行して PDF を開きます。失敗時はログを表示します。
6. **資料** — 「資料」で人物・場所・プロットのキャンバスを編集し、「資料を保存」で `notes/materials.json` に保存します。
7. **資料を見ながら執筆** — 執筆画面の資料ペインで検索するか、カードをピンします。ペインを閉じても執筆とプレビューは使えます。
8. **任意の連携** — 段落に資料を紐付けると `notes/links.json` に保存します。無くても執筆と PDF は成り立ちます。

作品フォルダの形は [作品フォルダ](docs/format/project-layout.md) です。

## サンプル

`samples/harbor-lamp` には、ルビ付き本文、人物と場所、プロットの拍、任意の段落リンクが入っています。

## コマンド

```bash
pnpm install
pnpm test
pnpm lint
pnpm typecheck
```

## 既知の制限

- プレビューのルビ位置と PDF の組版は一致しません。
- 縦中横と傍点は未対応です。
- インストーラの配布はしません。

詳細は [既知の制限](docs/known-limits.md) です。

## 文書

- [アーキテクチャ](docs/architecture.md)
- [コーディングルール](docs/coding-rules.md)
- [ブランチ運用](docs/branching.md)
- [記法](docs/format/markup.md)
- [作品フォルダ](docs/format/project-layout.md)
- [用語](docs/domain/glossary.md)
- [既知の制限](docs/known-limits.md)

## ブランチ

ベースブランチは `develop` です。`main` はリリース用で、`develop` をマージしたときだけ更新します。
