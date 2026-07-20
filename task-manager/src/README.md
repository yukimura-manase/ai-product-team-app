# 個人タスク管理ツール（仮称）

複数プロジェクトのタスクを1つのWebアプリで一元管理し、「今日・今週、何をどの順でやるべきか」を把握するための **ローカル完結型・シングルユーザー** のタスク管理ツール。オーナーのPC上で起動し、データは外部に送信されない（オフラインで全機能動作）。

主な機能: タスクCRUD / ステータス4段階・優先度・期限・タグ・メモ / リスト・カンバン（D&D）・カレンダーの3表示 / 絞り込み・並び替え / 期限切れ・本日期限の強調表示 / 完了タスクのアーカイブ（要件 F-01〜F-13）。

## 技術スタック

| レイヤー | 技術 |
| --- | --- |
| フレームワーク | Next.js 15（App Router）+ React 19 + TypeScript 5 |
| DB | SQLite 単一ファイル（`../data/app.db`）+ Prisma 6 + better-sqlite3 |
| UI | Tailwind CSS 4 + shadcn/ui（Radix UI）+ lucide-react |
| ドメインライブラリ | dnd-kit（カンバンD&D）/ date-fns（期限判定）/ Zod（入力検証） |
| テスト | Vitest（単体）/ Playwright + Chromium（E2E） |

選定理由・比較は [技術仕様書](../docs/02_specs/技術仕様書.md) を参照。

## セットアップ

前提: **Node.js 22.x（LTS）**（`node --version` で確認）。

```bash
cd task-manager/src
npm install          # 依存導入（postinstall で Prisma Client 生成）
npm run db:migrate   # DBスキーマ反映（../data/app.db が無ければ自動作成）
npm run db:seed      # （任意）サンプルデータ投入。既存データがあればスキップ（冪等）
```

## コマンド一覧

| 目的 | コマンド | 備考 |
| --- | --- | --- |
| 開発サーバー | `npm run dev` | http://localhost:3000（Turbopack・ホットリロード） |
| 本番ビルド | `npm run build` | `.next/` に成果物生成 |
| 本番起動（利用時） | `npm run start:local` | migrate 適用 + `next start` をまとめて実行 |
| 単体テスト | `npm run test` | Vitest（`tests/unit/`） |
| E2Eテスト | `npm run test:e2e` | Playwright/Chromium。本番ビルドを自動起動し、テスト毎にDBを既知状態へリセット（既存 `data/app.db` は退避・復元され破壊されない） |
| Lint | `npm run lint` | ESLint |
| DBスキーマ変更 | `npx prisma migrate dev --name <変更名>` | `prisma/migrations/` に履歴が生成される |
| DB内容の目視確認 | `npx prisma studio` | |

ポート競合時は `PORT=3001 npm run start:local` のように変更可能。運用手順の詳細（バックアップ・復元・トラブルシューティング）は [リリース手順書](../release/リリース手順書.md) を参照。

## ディレクトリ構成（概要）

```
task-manager/
├── data/app.db            # SQLite 実体（バックアップ = このファイルのコピー）
├── docs/ ui/ tests/ reports/ release/   # ドキュメント類（下記リンク）
└── src/                   # Next.js アプリ本体（本ディレクトリ）
    ├── prisma/            # schema.prisma（真実の源）・migrations・seed.ts
    ├── app/               # 画面（S-01〜S-08）: / board calendar projects archive
    ├── components/        # UI部品（task/ board/ calendar/ project/ tag/ layout/ ui/）
    ├── lib/
    │   ├── db.ts          # Prisma Client シングルトン
    │   ├── constants.ts   # ステータス/優先度/色の対応表（単一の真実の源）
    │   ├── date.ts        # 期限判定（期限切れ/本日/今週。設計書8章）
    │   ├── queries/       # 取得系（Server Components から呼ぶ）
    │   ├── actions/       # 更新系（Server Actions）
    │   └── validation/    # Zod スキーマ（フォーム検証 + URLクエリのフォールバック）
    └── tests/
        ├── unit/          # Vitest 単体テスト
        └── e2e/           # Playwright E2E（global-setup で DB 退避/復元）
```

設計ルール（要点）: 取得は Server Components + `lib/queries/`、更新は Server Actions + `lib/actions/`、絞り込み・並び替え・パネル開閉は URL クエリで表現。UI 層から Prisma を直接 import しない。詳細は [システム設計書](../docs/03_design/システム設計書.md)。

## ドキュメント一覧

| フェーズ | ドキュメント |
| --- | --- |
| 要件 | [要件定義書](../docs/01_requirements/要件定義書.md) |
| 技術選定 | [技術仕様書](../docs/02_specs/技術仕様書.md) |
| 設計 | [システム設計書](../docs/03_design/システム設計書.md) / [DB設計書](../docs/03_design/DB設計書.md) / [API設計書](../docs/03_design/API設計書.md) |
| UI | [ワイヤーフレーム](../ui/wireframes/ワイヤーフレーム.md) / [画面遷移図](../ui/wireframes/画面遷移図.md) / [UIコンポーネント仕様](../ui/components/UIコンポーネント仕様.md) |
| テスト | [テスト仕様書](../tests/テスト仕様書.md) / [テスト結果報告書](../reports/テスト結果報告書.md) |
| リリース・運用 | [リリース手順書](../release/リリース手順書.md) |
