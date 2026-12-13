# 作品フォルダ

アプリが開く作品は、このリポジトリには置かない。フォルダの形は次である。M1 の `core` はこの木を走査しない。`cranov.toml` の中身は文字列として `parseWorkMeta` が読む。

```text
my-novel/
  cranov.toml
  text/01.md
  notes/materials.json
  notes/links.json
  build/
```

- `cranov.toml` は題名、著者、判型である。初期値は A5 縦書き（`paper = "a5"`、`direction = "tate"`）。
- `text/*.md` が本文である。記法は [markup.md](markup.md) に従う。
- `notes/materials.json` は M4 の資料である。M1 では読まない。
- `notes/links.json` は M6 の任意の連携である。ファイルが無くても作品は成立する。
- `build/` は M3 が書く生成物である。
