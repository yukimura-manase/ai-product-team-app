# DB設計書 — 個人タスク管理ツール（仮称）

## 1. ドキュメント情報

| 項目 | 内容 |
| --- | --- |
| ドキュメント名 | 個人タスク管理ツール（仮称）DB設計書 |
| 版数 | 1.0 |
| 作成日 | 2026-07-19 |
| 作成者 | プロダクトアーキテクト |
| ステータス | ドラフト |
| 参照ドキュメント | `docs/01_requirements/要件定義書.md` 7章（データ要件）<br>`docs/02_specs/技術仕様書.md` 6章（データ管理方針） |
| 関連設計書 | `docs/03_design/システム設計書.md` / `docs/03_design/API設計書.md` |
| DB | SQLite 3.x（単一ファイル `task-manager/data/app.db`） / Prisma 6.x |

### 改訂履歴

| 版数 | 日付 | 変更内容 | 変更者 |
| --- | --- | --- | --- |
| 1.0 | 2026-07-19 | 初版作成 | プロダクトアーキテクト |

---

## 2. Prisma スキーマ全文（`src/prisma/schema.prisma`）

本ファイルがデータモデルの **単一の真実の源** である。要件定義書 7章のデータ要件（7.1 プロジェクト / 7.2 タスク / 7.3 タグ / 7.4 関連）を完全に反映する。

```prisma
// schema.prisma — 個人タスク管理ツール
// 参照: docs/03_design/DB設計書.md（本ファイルの仕様書）

generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["driverAdapters"] // better-sqlite3 アダプタ利用のため（技術仕様書 3.2）
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL") // .env: DATABASE_URL="file:../data/app.db"
}

// プロジェクト（要件 7.1 / F-01）
model Project {
  id          Int      @id @default(autoincrement())
  name        String   // プロジェクト名（必須。検証は Zod: 1〜100文字）
  description String?  // 説明（任意）
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  tasks Task[]
}

// タスク（要件 7.2 / F-02〜F-05, F-11〜F-13）
model Task {
  id          Int       @id @default(autoincrement())
  title       String    // タイトル（必須。検証は Zod: 1〜100文字）
  status      String    @default("TODO")   // TaskStatus: "TODO" | "IN_PROGRESS" | "ON_HOLD" | "DONE"（4.1参照）
  priority    String    @default("MEDIUM") // TaskPriority: "HIGH" | "MEDIUM" | "LOW"（4.1参照）
  dueDate     String?   // 期限日 "YYYY-MM-DD"（時刻・TZなし。4.2参照）
  note        String?   // メモ・詳細（プレーンテキスト / F-11）
  isArchived  Boolean   @default(false)    // アーカイブフラグ（F-13）
  completedAt DateTime? // 完了日時（ステータスが DONE になった時に記録。DONE 以外へ戻したら null）
  projectId   Int?      // 所属プロジェクト（null = 未所属を許容。6.1参照）
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  project Project?  @relation(fields: [projectId], references: [id], onDelete: SetNull)
  tags    TaskTag[]

  @@index([status])
  @@index([priority])
  @@index([dueDate])
  @@index([projectId])
  @@index([isArchived])
}

// タグ（要件 7.3 / F-10）
model Tag {
  id    Int    @id @default(autoincrement())
  name  String @unique // タグ名（重複不可。検証は Zod: 1〜30文字）
  color String @default("#6B7280") // 表示色 "#RRGGBB"（既定: グレー）

  tasks TaskTag[]
}

// タスク⇔タグ 中間テーブル（要件 7.4: タスク N:N タグ）
model TaskTag {
  taskId Int
  tagId  Int

  task Task @relation(fields: [taskId], references: [id], onDelete: Cascade)
  tag  Tag  @relation(fields: [tagId], references: [id], onDelete: Cascade)

  @@id([taskId, tagId])
  @@index([tagId])
}
```

---

## 3. テーブル定義書

Prisma が生成する物理テーブルの定義。型は SQLite の格納型。

### 3.1 Project（プロジェクト）

| カラム名 | 型 | NULL | 既定値 | 制約 | 説明 |
| --- | --- | --- | --- | --- | --- |
| id | INTEGER | 不可 | 自動採番 | PRIMARY KEY (AUTOINCREMENT) | プロジェクトID |
| name | TEXT | 不可 | — | — （長さ検証はZod: 1〜100文字） | プロジェクト名 |
| description | TEXT | 可 | NULL | — （Zod: 最大500文字） | 補足説明 |
| createdAt | DATETIME | 不可 | 現在日時 | — | 作成日時（UTC ISO8601 で格納） |
| updatedAt | DATETIME | 不可 | — | Prisma が更新時に自動設定 | 更新日時 |

### 3.2 Task（タスク）

| カラム名 | 型 | NULL | 既定値 | 制約 | 説明 |
| --- | --- | --- | --- | --- | --- |
| id | INTEGER | 不可 | 自動採番 | PRIMARY KEY (AUTOINCREMENT) | タスクID |
| title | TEXT | 不可 | — | — （Zod: 1〜100文字） | タイトル |
| status | TEXT | 不可 | `'TODO'` | 値域はアプリ層で保証（4.1） | ステータス（TODO / IN_PROGRESS / ON_HOLD / DONE） |
| priority | TEXT | 不可 | `'MEDIUM'` | 値域はアプリ層で保証（4.1） | 優先度（HIGH / MEDIUM / LOW）。要件の既定値「中」 |
| dueDate | TEXT | 可 | NULL | 形式 `YYYY-MM-DD`（Zodで保証） | 期限日。NULL = 期限なし |
| note | TEXT | 可 | NULL | — （Zod: 最大10000文字） | メモ・詳細（プレーンテキスト） |
| isArchived | BOOLEAN (INTEGER 0/1) | 不可 | `false` | — | アーカイブ済みか。要件の初期値「未アーカイブ」 |
| completedAt | DATETIME | 可 | NULL | — | 完了にした日時。DONE 遷移時に記録、DONE 解除時に NULL |
| projectId | INTEGER | 可 | NULL | FK → Project.id（ON DELETE SET NULL） | 所属プロジェクト。NULL = 未所属 |
| createdAt | DATETIME | 不可 | 現在日時 | — | 作成日時 |
| updatedAt | DATETIME | 不可 | — | Prisma が自動設定 | 更新日時 |

インデックス: `status` / `priority` / `dueDate` / `projectId` / `isArchived`（5章参照）

### 3.3 Tag（タグ）

| カラム名 | 型 | NULL | 既定値 | 制約 | 説明 |
| --- | --- | --- | --- | --- | --- |
| id | INTEGER | 不可 | 自動採番 | PRIMARY KEY (AUTOINCREMENT) | タグID |
| name | TEXT | 不可 | — | UNIQUE（Zod: 1〜30文字） | タグ名（重複不可） |
| color | TEXT | 不可 | `'#6B7280'` | 形式 `#RRGGBB`（Zodで保証） | 表示色。未指定時は既定グレー。UI はプリセット8色から選択させる |

### 3.4 TaskTag（タスク⇔タグ 中間テーブル）

| カラム名 | 型 | NULL | 既定値 | 制約 | 説明 |
| --- | --- | --- | --- | --- | --- |
| taskId | INTEGER | 不可 | — | 複合PK / FK → Task.id（ON DELETE CASCADE） | タスクID |
| tagId | INTEGER | 不可 | — | 複合PK / FK → Tag.id（ON DELETE CASCADE） | タグID |

インデックス: 複合PK `(taskId, tagId)` が taskId 起点の検索を、追加インデックス `tagId` がタグ絞り込み（F-08）を担保。

---

## 4. enum の扱い

### 4.1 SQLite での enum 表現方針

**Prisma は SQLite プロバイダで `enum` をサポートしない**。そのため以下の方針とする。

1. DB 上は `TEXT` カラムとして保持する（`status` / `priority`）。
2. 値域は **アプリ層で二重に保証** する。
   - 型: `lib/constants.ts` の TypeScript ユニオン型 + `as const` 定数（下記）。
   - 実行時: すべての書き込みが Server Action の Zod `z.enum` 検証（API設計書 6章）を通過する。書き込み経路は Server Actions のみ（システム設計書 4.2）なので、不正値は構造的に混入しない。
3. DB の CHECK 制約は追加しない（Prisma migrate の管理外となる手書きSQLの保守コストが、シングルユーザー・単一書き込み経路の本アプリでは見合わないため）。

```typescript
// lib/constants.ts（単一の真実の源。UI の表示ラベル・色もここに集約）
export const TASK_STATUSES = ["TODO", "IN_PROGRESS", "ON_HOLD", "DONE"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ["HIGH", "MEDIUM", "LOW"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: "未着手",
  IN_PROGRESS: "進行中",
  ON_HOLD: "保留",
  DONE: "完了",
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  HIGH: "高",
  MEDIUM: "中",
  LOW: "低",
};
```

| 論理値 | DB格納値 | 表示（F-03/F-04） | 備考 |
| --- | --- | --- | --- |
| 未着手 | `TODO` | 未着手（グレー） | 新規作成時の初期値 |
| 進行中 | `IN_PROGRESS` | 進行中（ブルー） | |
| 保留 | `ON_HOLD` | 保留（アンバー） | |
| 完了 | `DONE` | 完了（グリーン） | 遷移時に `completedAt` を記録 |
| 高 | `HIGH` | 高（レッド） | |
| 中 | `MEDIUM` | 中（アンバー） | 既定値（要件 F-04） |
| 低 | `LOW` | 低（グレー） | |

### 4.2 期限日（dueDate）を TEXT で持つ判断

`dueDate` は Prisma の `DateTime` ではなく **`String`（`"YYYY-MM-DD"`）** で保持する。

- 要件 F-05 で期限は「日付単位・時刻なし」であり、`DateTime`（UTC格納）にすると保存時・表示時のタイムゾーン変換で日付ズレ事故が起きやすい。
- `"YYYY-MM-DD"` は辞書順=日付順が成立するため、文字列のままインデックスによる範囲検索・並び替えが可能（NF-01）。
- 期限判定（F-12）も文字列比較で完結する（システム設計書 8章）。

`createdAt` / `updatedAt` / `completedAt` は「時点」の記録であり、通常どおり `DateTime`（UTC格納・表示時にローカルTZへ date-fns で整形）とする。

---

## 5. インデックス方針

NF-01（数千件で1〜2秒以内）を満たすため、絞り込み・並び替え（F-08）で使用するカラムに単一インデックスを付与する。

| テーブル | インデックス | 用途 |
| --- | --- | --- |
| Task | `status` | ステータス絞り込み（F-08）・カンバン列分け（F-07） |
| Task | `priority` | 優先度絞り込み・並び替え |
| Task | `dueDate` | 期限絞り込み（期限切れ/本日/今週）・並び替え・月間取得（F-09） |
| Task | `projectId` | プロジェクト別一覧（F-06） |
| Task | `isArchived` | 全クエリの既定条件（F-13） |
| TaskTag | `(taskId, tagId)` 複合PK + `tagId` | タグ絞り込み（F-08/F-10） |
| Tag | `name` UNIQUE | 重複防止（要件 7.3）兼 検索 |

- 複合インデックスは設けない。数千件規模では単一インデックスで十分であり（SQLite のプランナ計測後に必要なら追加）、MVP では過剰設計としない。
- `priority` の並び替えは `HIGH < LOW < MEDIUM` と辞書順が論理順と一致しないため、**並び替え時のみ** `lib/queries/tasks.ts` で CASE 式相当（Prisma では取得後の安定ソート、または `queryRaw` の CASE）を用いる。実装は「`orderBy: priority` を使わず、定義順マップ `{HIGH:0, MEDIUM:1, LOW:2}` で取得後にソート」で可（対象は絞り込み後の表示件数のみで軽量）。

---

## 6. 削除時の挙動

### 6.1 プロジェクト削除（F-01 の設計判断）

要件 F-01 は「削除時に配下タスクの扱いを確認するダイアログを表示」を求めている。これを踏まえ、**削除時の配下タスクの扱いは利用者が2択で選ぶ** 設計とする。

| 選択肢 | 動作 | 実装 |
| --- | --- | --- |
| A: タスクもまとめて削除 | 配下タスク（アーカイブ済み含む）を削除してからプロジェクトを削除 | `deleteProject(id, { mode: "cascade" })` が `$transaction` で `task.deleteMany({ where: { projectId } })` → `project.delete` |
| B: タスクを未所属で残す | 配下タスクの `projectId` を NULL にしてプロジェクトのみ削除 | `deleteProject(id, { mode: "detach" })`。FK の `ON DELETE SET NULL` により `project.delete` のみで成立 |

- **DB の外部キーは `onDelete: SetNull` とする**。DB 既定の挙動を「消えない側（安全側）」に倒し、タスクの一括削除は必ずアプリ層の明示的な選択（選択肢A）経由でのみ起きるようにする（誤操作によるデータ喪失防止）。
- そのため `Task.projectId` は **NULL 許容（未所属タスクを許容）** と確定する（要件 7.2 で設計フェーズに委ねられた点の決定）。未所属タスクは S-01 の全件一覧に表示され、プロジェクト絞り込みでは「未所属」を選択肢に含める。
- 確認ダイアログには配下タスク件数（例: 「配下のタスク 12 件」）を表示する（システム設計書 7.3）。

### 6.2 タスク削除（F-02）

- `AlertDialog` による確認後、`task.delete`。中間テーブル `TaskTag` は `ON DELETE CASCADE` で自動削除。
- 物理削除とする（アーカイブ（F-13）が「消さずに残す」手段として別途存在するため、論理削除フラグは持たない）。

### 6.3 タグ削除（F-10）

- `tag.delete`。`TaskTag` は `ON DELETE CASCADE` で自動削除され、**タスク本体には影響しない**（タグ付けだけが外れる）。
- 確認ダイアログには「N 件のタスクからこのタグが外れます」を表示する。

### 6.4 アーカイブ（F-13）

- 削除ではなく `isArchived = true` への更新のみ。データは削除しない（要件どおり）。
- 通常の取得クエリは `isArchived: false` を **既定条件として必ず付与** する（`lib/queries/tasks.ts` に集約。画面側での付け忘れを防ぐ）。

---

## 7. ER図

```mermaid
erDiagram
    Project ||--o{ Task : "1:N（任意所属）"
    Task ||--o{ TaskTag : "1:N"
    Tag ||--o{ TaskTag : "1:N"

    Project {
        int id PK
        string name "必須"
        string description "NULL可"
        datetime createdAt
        datetime updatedAt
    }

    Task {
        int id PK
        string title "必須"
        string status "TODO/IN_PROGRESS/ON_HOLD/DONE 既定TODO"
        string priority "HIGH/MEDIUM/LOW 既定MEDIUM"
        string dueDate "YYYY-MM-DD NULL可"
        string note "NULL可"
        boolean isArchived "既定false"
        datetime completedAt "NULL可"
        int projectId FK "NULL可 ON-DELETE-SET-NULL"
        datetime createdAt
        datetime updatedAt
    }

    Tag {
        int id PK
        string name UK "重複不可"
        string color "RRGGBB 既定グレー"
    }

    TaskTag {
        int taskId PK,FK "ON-DELETE-CASCADE"
        int tagId PK,FK "ON-DELETE-CASCADE"
    }
```

（要件 7.4 のとおり、プロジェクト 1:N タスク、タスク N:N タグ（TaskTag 経由）を表現）

---

## 8. マイグレーション・シードデータ方針

### 8.1 マイグレーション

| 項目 | 方針 |
| --- | --- |
| 管理方法 | `prisma/schema.prisma` を変更 → `npx prisma migrate dev --name <変更内容>` で `prisma/migrations/` に SQL を生成し、**マイグレーションファイルを必ず Git にコミット** する |
| 初回マイグレーション | 名称 `init`（本書 2章のスキーマ全文） |
| 適用（利用時） | `npm run db:migrate`（= `prisma migrate deploy`）。`npm run start:local` に組み込み、利用者が意識せず最新化される（技術仕様書 9.2） |
| DBファイル | `data/app.db` が存在しなければ migrate 時に自動作成。`data/` ディレクトリは `.gitkeep` のみコミットし、`app.db` は `.gitignore` に登録する |
| 破壊的変更 | MVP 期間中は既存カラムの削除・型変更を避け、追加中心で進める。やむを得ない場合は README にバックアップ（`app.db` コピー）を促す注記を出す |

### 8.2 シードデータ

| 項目 | 方針 |
| --- | --- |
| 位置づけ | **開発・動作確認用のみ**。利用者の本番データには投入しない（要件 前提6: データ移行なし・新規登録から開始） |
| 実装 | `prisma/seed.ts`。`package.json` の `prisma.seed` に登録し、`npm run db:seed` で明示実行（自動実行はしない） |
| 冪等性 | 実行時に既存データが 1 件でもあれば **何もせず終了** する（誤って実データへ混入させない） |
| 内容 | プロジェクト2件（例: 「新製品企画」「社内改善」）/ タグ3件（例: 会議・資料作成・要確認）/ タスク約15件（4ステータス・3優先度・期限切れ/本日/今週/期限なし・アーカイブ済み1件を網羅し、F-08/F-12/F-13 の動作確認ができる分布にする） |

### 8.3 バックアップとの関係

バックアップは技術仕様書 6.3 のとおり `app.db` の手動ファイルコピーで行う（本設計で追加の仕組みは設けない。NF-03 / 前提制約8）。
