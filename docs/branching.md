# ブランチ運用

```mermaid
flowchart LR
  feat[featブランチ]
  fix[fixブランチ]
  develop[develop]
  mainNode[main]
  feat --> develop
  fix --> develop
  develop -->|リリース| mainNode
```

- `develop` がベースブランチであり、GitHub の既定ブランチである。作業ブランチはここから切る。
- `main` はリリースブランチである。`develop` を `main` にマージしたときだけ更新する。このマージは、リリースすると依頼されたときだけ行う。
- 機能追加は `feat/<Issue番号>-<短い英語>` を `develop` から切り、`develop` へマージする。
- バグ修正は `fix/<Issue番号>-<短い英語>` を `develop` から切り、`develop` へマージする。
- `develop` と `main` へ直接コミットしない。
- リポジトリ作成時の最初のコミットだけは `develop` に置き、同じコミットから `main` を作る。それ以降はこの運用に従う。
