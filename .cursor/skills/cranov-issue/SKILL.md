---
name: cranov-issue
description: >-
  Cranov リポジトリのオープンな GitHub Issue を確認し、依存が解けた先頭の 1 件を
  develop から切った feat または fix ブランチで、docs/architecture.md と
  docs/coding-rules.md に従って実装し、develop へマージする。
  実装を始めるとき、次の Issue を進めるとき、マイルストーンを進めるときに使う。
---

# Cranov Issue

製品コードを変える前に、この手順で Issue を 1 件実装する。

## 手順

1. `docs/architecture.md`、`docs/coding-rules.md`、`docs/branching.md` を読む。依頼が記法に触れるときは `docs/format/markup.md` も読む。
2. `gh auth status` を実行する。未認証なら止まり、`gh auth login` を案内する。
3. 作業ツリーが汚れていれば止まる。
4. 対象 Issue を決める。
   - 番号の指定があればその Issue。
   - 無ければ `gh issue list --state open --limit 100 --json number,title,labels,milestone` でオープンな Issue を見る。
   - マイルストーンが付いているものだけを候補にする。マイルストーン番号の若い順、同じ中では Issue 番号順。
   - 候補は `gh issue view <番号> --json title,body,labels,state` で本文を読む。
   - `## 依存` に `#番号` があり、その Issue がオープンなら飛ばす。`なし` は依存が無い。
   - `## 完了条件` が無い、または箇条書きが空なら着手しない。不足をその Issue にコメントして、次の候補へ進む。候補が尽きれば止まる。
5. 着手する番号と完了条件を短く述べてから編集する。
6. `git fetch origin develop` のあと `develop` を最新にし、そこからブランチを切る。ラベルに `fix` があれば `fix/<番号>-<短い英語>`、無ければ `feat/<番号>-<短い英語>`。`main` からは切らない。
7. `## 触ってよいパス` の外は変えない。コミットは作業ブランチだけに行う。`develop` と `main` へ直接コミットしない。
8. `core` を変更したら、完了条件にあるコマンドを実行する。書いてなければ `pnpm test`、`pnpm lint`、`pnpm typecheck` を実行する。失敗したらマージしない。
9. `develop` 向けの PR を作る。本文に `Closes #<番号>` を書く。検証が通ったら `develop` へマージする。`main` へはマージしない。
10. 依頼が次の 1 件、または番号が 1 つだけならここで止める。マイルストーンを進める依頼なら、同じマイルストーンの次の Issue に戻る。

## ブランチと PR

```text
git fetch origin develop
git checkout develop
git pull --ff-only origin develop
git checkout -b feat/12-parse-chapter-file
```

PR のマージ先は `develop`。マージは merge コミット。`gh pr merge --merge` を使う。

```text
Closes #12
```

リリース（`develop` から `main`）は、リリースすると依頼されたときだけ行う。
