# Cranov

縦書きの小説を、ルビ記法とローカルの LuaLaTeX で書くデスクトップツールです。

本文は横書きの記法で保存します。隣のプレビューは縦書きで読むための速報です。組版の正は LuaLaTeX が出す PDF です。

## 開発に必要なもの

- Node.js 22 以上
- pnpm 9
- このリポジトリの作業では GitHub CLI (`gh`)

M2 以降で使います。M1 の本文カーネルでは起動しません。

- Rust（Tauri 2）
- WebView2（Windows）
- TeX Live の LuaLaTeX

## コマンド

```bash
pnpm install
pnpm test
pnpm lint
pnpm typecheck
```

## 文書

- [アーキテクチャ](docs/architecture.md)
- [コーディングルール](docs/coding-rules.md)
- [ブランチ運用](docs/branching.md)
- [記法](docs/format/markup.md)
- [作品フォルダ](docs/format/project-layout.md)
- [用語](docs/domain/glossary.md)

## ブランチ

ベースブランチは `develop` です。`main` はリリース用で、`develop` をマージしたときだけ更新します。
