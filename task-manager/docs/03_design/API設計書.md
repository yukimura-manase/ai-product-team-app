# API設計書 — 個人タスク管理ツール（仮称）

## 1. ドキュメント情報

| 項目 | 内容 |
| --- | --- |
| ドキュメント名 | 個人タスク管理ツール（仮称）API設計書 |
| 版数 | 1.2 |
| 作成日 | 2026-07-19 |
| 作成者 | プロダクトアーキテクト |
| ステータス | ドラフト |
| 参照ドキュメント | `docs/01_requirements/要件定義書.md`（F-01〜F-13）<br>`docs/02_specs/技術仕様書.md`（3章・7章） |
| 関連設計書 | `docs/03_design/システム設計書.md`（4章・5章）/ `docs/03_design/DB設計書.md` |

### 改訂履歴

| 版数 | 日付 | 変更内容 | 変更者 |
| --- | --- | --- | --- |
| 1.0 | 2026-07-19 | 初版作成 | プロダクトアーキテクト |
| 1.1 | 2026-07-19 | 6.4 の `sort`/`order` 既定値を `createdAt`/`desc` から `dueDate`/`asc`（期限が近い順）へ変更。3.3 Q-01 の既定並び順記載も同期（PM裁定によるUX優先） | プログラマー |
| 1.2 | 2026-07-19 | Q-05 の出力にアーカイブ済みタスク件数 `archivedTaskCount` を追加（BUG-01修正: プロジェクト削除ダイアログの件数表示と削除範囲の不一致解消） | プログラマー |

---

## 2. 設計方針

### 2.1 Server Actions 中心（Route Handlers は作らない）

技術仕様書 3.2・5.1 の方針に基づき、本アプリの「API」は次の 2 種類の **サーバー内 TypeScript 関数** として実装する。HTTP エンドポイント（Route Handlers, `app/api/`）は **MVP では 1 本も作成しない**。

| 種別 | 置き場所 | 呼び出し元 | 用途 |
| --- | --- | --- | --- |
| 取得系（Query） | `lib/queries/` | Server Components（各 `page.tsx`） | 一覧・詳細・カレンダー用データの取得 |
| 更新系（Action） | `lib/actions/`（`"use server"`） | Client Components のフォーム / イベントハンドラ | CRUD・ステータス変更・アーカイブ |

**判断理由**: シングルユーザー・ローカル完結で外部クライアントが存在しないため、HTTP API 層（ルーティング・シリアライズ・fetch クライアント・CORS）は純粋なオーバーヘッドとなる。Server Actions なら入力型〜戻り値まで TypeScript の型が一気通貫し、実装量が最小になる（MVP最速・NF-04）。将来外部連携が必要になった場合のみ、`lib/queries` / `lib/actions` を内側からそのまま呼ぶ Route Handlers を追加する（ロジックの二重実装は不要な構造にしてある）。

### 2.2 共通ルール

1. 更新系 Action は必ず「**Zod 検証 → Prisma 更新 → revalidatePath → `ActionResult` 返却**」の順で実装する（システム設計書 4.2）。
2. 取得系 Query の絞り込み・並び替えは Prisma の `where` / `orderBy` に変換して SQLite 側で実行する（NF-01。優先度ソートのみ DB設計書 5章の注記どおり定義順マップで実施）。
3. 取得系は `isArchived: false` を既定条件とする（`getArchivedTasks` のみ例外）。
4. ID はすべて正の整数（`z.coerce.number().int().positive()`）。

### 2.3 戻り値の統一型

```typescript
// lib/types.ts
export type ActionResult<T = void> =
  | { ok: true; data: T }
  | {
      ok: false;
      message: string;                        // 画面にそのまま表示できる日本語メッセージ
      fieldErrors?: Record<string, string[]>; // 項目別エラー（フォーム表示用）
    };
```

---

## 3. 操作一覧表

### 3.1 取得系（Query — `lib/queries/`）

| ID | 操作名 | 関数 | 入力 | 出力 | 対応機能 | 主な呼び出し画面 |
| --- | --- | --- | --- | --- | --- | --- |
| Q-01 | タスク一覧取得（絞り込み・並び替え） | `getTasks` | `TaskFilter` | `TaskListItem[]` | F-06, F-08, F-12, F-13 | S-01, S-02 |
| Q-02 | タスク詳細取得 | `getTaskById` | `id: number` | `TaskDetail \| null` | F-02, F-11 | S-05 |
| Q-03 | カレンダー用月間タスク取得 | `getTasksForMonth` | `month: string ("YYYY-MM")`, `filter?: Pick<TaskFilter, "projectId" \| "tagIds">` | `TaskListItem[]`（期限あり・未アーカイブのみ） | F-09, F-12 | S-03 |
| Q-04 | アーカイブ済みタスク一覧取得 | `getArchivedTasks` | なし | `TaskListItem[]`（`isArchived: true` のみ、`completedAt` 降順） | F-13 | S-08 |
| Q-05 | プロジェクト一覧取得 | `getProjects` | なし | `ProjectWithCount[]`（未アーカイブタスク件数 + アーカイブ済みタスク件数付き、`createdAt` 昇順） | F-01, F-06 | S-06, 各画面のフィルタ |
| Q-06 | タグ一覧取得 | `getTags` | なし | `TagDto[]`（`name` 昇順、付与タスク件数付き） | F-10 | S-07, S-04, フィルタ |

### 3.2 更新系（Server Actions — `lib/actions/`）

| ID | 操作名 | 関数 | 入力 | 出力 | 対応機能 | 主な呼び出し画面 |
| --- | --- | --- | --- | --- | --- | --- |
| A-01 | プロジェクト作成 | `createProject` | `ProjectInput` | `ActionResult<{ id: number }>` | F-01 | S-06 |
| A-02 | プロジェクト更新 | `updateProject` | `id: number`, `ProjectInput` | `ActionResult` | F-01 | S-06 |
| A-03 | プロジェクト削除 | `deleteProject` | `id: number`, `{ mode: "cascade" \| "detach" }` | `ActionResult` | F-01 | S-06 |
| A-04 | タスク作成 | `createTask` | `TaskInput` | `ActionResult<{ id: number }>` | F-02〜F-05, F-10, F-11 | S-04 |
| A-05 | タスク更新 | `updateTask` | `id: number`, `TaskInput` | `ActionResult` | F-02〜F-05, F-10, F-11 | S-04, S-05 |
| A-06 | タスク削除 | `deleteTask` | `id: number` | `ActionResult` | F-02 | S-01, S-05 |
| A-07 | ステータス変更 | `updateTaskStatus` | `id: number`, `status: TaskStatus` | `ActionResult` | F-03, F-07 | S-01（行内セレクト）, S-02（D&D）, S-05 |
| A-08 | アーカイブ | `archiveTask` | `id: number` | `ActionResult` | F-13 | S-01, S-05 |
| A-09 | アーカイブ解除 | `unarchiveTask` | `id: number` | `ActionResult` | F-13 | S-08 |
| A-10 | タグ作成 | `createTag` | `TagInput` | `ActionResult<{ id: number }>` | F-10 | S-07, S-04 |
| A-11 | タグ更新（名称・色変更） | `updateTag` | `id: number`, `TagInput` | `ActionResult` | F-10 | S-07 |
| A-12 | タグ削除 | `deleteTag` | `id: number` | `ActionResult` | F-10 | S-07 |

### 3.3 操作ごとの補足仕様

| ID | 補足仕様 |
| --- | --- |
| Q-01 | フィルタ未指定時は「未アーカイブ全件・期限昇順（期限なしは末尾）」。複数条件は AND 結合、同一項目内の複数値（status 等）は OR（`in`）。タグは「指定タグの **いずれか** を持つ」（`tags: { some: { tagId: { in } } }`） |
| Q-03 | `dueDate` が `month` の月初〜月末（`"YYYY-MM-01" <= dueDate <= "YYYY-MM-31"` 相当の文字列範囲。月末は date-fns `endOfMonth` で算出）かつ `isArchived: false` のタスクを返す。期限なしタスクは対象外（F-09） |
| A-03 | `mode: "cascade"` は `$transaction` で配下タスク削除→プロジェクト削除。`"detach"` はプロジェクト削除のみ（FK の SET NULL でタスクが未所属化）。詳細は DB設計書 6.1 |
| A-04 | `status` 省略時 `TODO`、`priority` 省略時 `MEDIUM`。`status: "DONE"` で作成された場合は `completedAt = now()` を設定 |
| A-05 | `tagIds` は **全置換**（`TaskTag` を `deleteMany` → `createMany` する `$transaction`）。差分更新はしない（実装単純化）。ステータスが変わる場合は A-07 と同じ `completedAt` ルールを適用 |
| A-07 | `DONE` への遷移時: `completedAt = now()`。`DONE` から他ステータスへの遷移時: `completedAt = null`。同一ステータスへの変更は no-op として `ok: true` |
| A-08 | 対象タスクが `status: "DONE"` でない場合は業務エラー `「完了タスクのみアーカイブできます」` を返す（F-13: 完了タスクのアーカイブ）。既にアーカイブ済みなら no-op |
| A-09 | `isArchived = false` に戻すのみ（ステータスは `DONE` のまま維持） |
| A-12 | 削除前に付与タスク件数を UI が表示（Q-06 の件数を利用）。削除は `TaskTag` を CASCADE で自動掃除（DB設計書 6.3） |

---

## 4. 入出力型定義（`lib/types.ts`）

```typescript
import type { TaskStatus, TaskPriority } from "@/lib/constants"; // DB設計書 4.1

// ---------- 入力型（Zod スキーマから z.infer で導出。6章参照） ----------

export type ProjectInput = {
  name: string;               // 1〜100文字
  description?: string | null; // 最大500文字。空文字は null に正規化
};

export type TaskInput = {
  title: string;              // 1〜100文字
  projectId?: number | null;  // null = 未所属
  status?: TaskStatus;        // 省略時 "TODO"
  priority?: TaskPriority;    // 省略時 "MEDIUM"
  dueDate?: string | null;    // "YYYY-MM-DD"。null = 期限なし
  tagIds?: number[];          // 省略時 []（全置換方式）
  note?: string | null;       // 最大10000文字
};

export type TagInput = {
  name: string;               // 1〜30文字、重複不可
  color?: string;             // "#RRGGBB"。省略時 "#6B7280"
};

export type DeleteProjectOptions = {
  mode: "cascade" | "detach"; // DB設計書 6.1
};

// ---------- 絞り込み・並び替え（URLクエリ ⇔ Q-01。システム設計書 5.1） ----------

export type TaskSortKey = "dueDate" | "priority" | "createdAt" | "updatedAt";
export type DueFilter = "overdue" | "today" | "week" | "none";

export type TaskFilter = {
  projectId?: number | "none";   // "none" = 未所属のみ（URLでは project=none）
  statuses?: TaskStatus[];       // OR 条件
  priorities?: TaskPriority[];   // OR 条件
  tagIds?: number[];             // いずれかを持つ（OR）
  due?: DueFilter;               // 期限フィルタ（判定はシステム設計書 8章の仕様に一致させる）
  keyword?: string;              // Could（F-08）。title の部分一致。MVPでは未実装で可
  sort?: TaskSortKey;            // 既定 "dueDate"
  order?: "asc" | "desc";        // 既定 "asc"
};

// ---------- 出力型（DTO。Prisma 生成型は UI に露出させない） ----------

export type TagDto = {
  id: number;
  name: string;
  color: string;      // "#RRGGBB"
  taskCount?: number; // Q-06 のみ設定
};

export type TaskListItem = {
  id: number;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;             // "YYYY-MM-DD"
  isArchived: boolean;
  project: { id: number; name: string } | null;
  tags: Pick<TagDto, "id" | "name" | "color">[];
  createdAt: Date;
  updatedAt: Date;
};

export type TaskDetail = TaskListItem & {
  note: string | null;
  completedAt: Date | null;
};

export type ProjectWithCount = {
  id: number;
  name: string;
  description: string | null;
  taskCount: number;         // 未アーカイブタスク件数
  archivedTaskCount: number; // アーカイブ済みタスク件数（A-03 削除ダイアログの影響表示に使用。v1.2）
  createdAt: Date;
  updatedAt: Date;
};
```

- `due` フィルタの Prisma 変換（`lib/queries/tasks.ts` 内。`today = getToday()`）:
  - `overdue`: `dueDate < today` かつ `status != "DONE"`
  - `today`: `dueDate = today`
  - `week`: `today <= dueDate <= 今週日曜`（システム設計書 8.1: 月曜始まり）
  - `none`: `dueDate = null`

---

## 5. エラーレスポンス方針

### 5.1 原則

1. 更新系 Action は **例外を投げず `ActionResult` を返す**。呼び出し側は `ok` で分岐し、`fieldErrors` はフォーム項目下、`message` は toast またはダイアログ内に表示する。
2. 予期しないエラー（DB破損等）のみ throw し、`app/error.tsx` に委ねる（システム設計書 6章）。
3. メッセージは利用者に見せる日本語文とする。技術情報（Prisma エラーコード等）は `console.error` にのみ出す。

### 5.2 エラー変換表

| 発生源 | 条件 | 返却 |
| --- | --- | --- |
| Zod 検証失敗 | `safeParse` が失敗 | `{ ok: false, message: "入力内容を確認してください", fieldErrors: z.flattenError() の fieldErrors }` |
| Prisma `P2002`（unique違反） | タグ名重複（A-10/A-11） | `{ ok: false, message: "同じ名前のタグが既に存在します", fieldErrors: { name: [...] } }` |
| Prisma `P2025`（対象なし） | 更新・削除対象が存在しない（別画面で削除済み等） | `{ ok: false, message: "対象が見つかりません。画面を再読み込みしてください" }` |
| 業務ルール違反 | A-08 で `status != "DONE"` | `{ ok: false, message: "完了タスクのみアーカイブできます" }` |
| 存在しない外部キー | `projectId` / `tagIds` に存在しないID（P2003/P2025） | `{ ok: false, message: "指定したプロジェクトまたはタグが存在しません" }` |
| 上記以外 | — | throw（エラーバウンダリで「エラーが発生しました / 再試行」画面） |

### 5.3 取得系のエラー

- Q-02 で対象が存在しない場合は **例外ではなく `null`** を返し、画面側で「タスクが見つかりません」を表示する。
- URLクエリの不正値はエラーにせず既定値へフォールバック（システム設計書 7.2）。

---

## 6. バリデーションルール一覧（Zod スキーマ仕様）

`lib/validation/` に定義し、Action 内で `safeParse` する。文字列はすべて `.trim()` 後に検証し、任意項目の空文字は `null` に正規化する。

### 6.1 プロジェクト（`lib/validation/project.ts` — A-01, A-02）

| 項目 | ルール | エラーメッセージ（例） |
| --- | --- | --- |
| `name` | 必須 / trim後 1〜100文字 | 「プロジェクト名を入力してください」「100文字以内で入力してください」 |
| `description` | 任意 / 最大500文字 / 空文字→null | 「500文字以内で入力してください」 |
| `mode`（A-03） | `z.enum(["cascade", "detach"])` | —（UI選択のため通常発生しない） |

### 6.2 タスク（`lib/validation/task.ts` — A-04, A-05, A-07）

| 項目 | ルール | エラーメッセージ（例） |
| --- | --- | --- |
| `title` | 必須 / trim後 1〜100文字 | 「タイトルを入力してください」「100文字以内で入力してください」 |
| `projectId` | 任意 / 正の整数 or null | 「プロジェクトの指定が不正です」 |
| `status` | `z.enum(TASK_STATUSES)` / 省略時 `"TODO"` | 「ステータスの値が不正です」 |
| `priority` | `z.enum(TASK_PRIORITIES)` / 省略時 `"MEDIUM"` | 「優先度の値が不正です」 |
| `dueDate` | 任意 / 正規表現 `^\d{4}-\d{2}-\d{2}$` **かつ** date-fns `isValid(parseISO(v))` で実在日チェック（`2026-02-30` 等を拒否） / 空文字→null | 「期限は YYYY-MM-DD 形式で入力してください」「存在しない日付です」 |
| `tagIds` | 任意 / 正の整数の配列 / 重複IDは自動排除（`[...new Set()]`） / 省略時 `[]` | 「タグの指定が不正です」 |
| `note` | 任意 / 最大10000文字 / 空文字→null | 「メモは10000文字以内で入力してください」 |

- 期限の過去日は **エラーにしない**（過去の期限を登録して即「期限切れ」表示にする使い方を許容。F-12）。

### 6.3 タグ（`lib/validation/tag.ts` — A-10, A-11）

| 項目 | ルール | エラーメッセージ（例） |
| --- | --- | --- |
| `name` | 必須 / trim後 1〜30文字 /（重複は DB UNIQUE + P2002 変換で検出） | 「タグ名を入力してください」「30文字以内で入力してください」 |
| `color` | 任意 / 正規表現 `^#[0-9a-fA-F]{6}$` / 省略時 `"#6B7280"` | 「色の形式が不正です」 |

### 6.4 URLクエリ（`lib/validation/task.ts` の `taskFilterSchema` — Q-01, Q-03）

フォームと異なり **失敗させない**。各項目に `.catch(既定値)` を付け、不正値は既定値に丸める（システム設計書 5.1/7.2）。

| パラメータ | ルール | 既定値 |
| --- | --- | --- |
| `project` | 正の整数 or `"none"` | なし（全件） |
| `status` | カンマ区切り→配列、各値 `z.enum(TASK_STATUSES)`。不正値は配列から除外 | なし |
| `priority` | 同上（`TASK_PRIORITIES`） | なし |
| `tag` | カンマ区切り→正の整数配列 | なし |
| `due` | `z.enum(["overdue", "today", "week", "none"])` | なし |
| `sort` | `z.enum(["dueDate", "priority", "createdAt", "updatedAt"])` | `"dueDate"` |
| `order` | `z.enum(["asc", "desc"])` | `"asc"` |
| `month` | 正規表現 `^\d{4}-\d{2}$` かつ月が 01〜12 | 当月 |
| `task` | 正の整数 | なし（パネル閉） |
| `q` | 最大100文字（Could。MVPでは無視してよい） | なし |

### 6.5 ID 引数（全 Action 共通）

`z.coerce.number().int().positive()`。失敗時は `{ ok: false, message: "対象の指定が不正です" }`。

---

## 7. 要件トレーサビリティ（機能ID → 操作ID）

| 機能ID | 機能名 | 対応する操作 |
| --- | --- | --- |
| F-01 | プロジェクト管理 | Q-05, A-01, A-02, A-03 |
| F-02 | タスクCRUD | Q-01, Q-02, A-04, A-05, A-06 |
| F-03 | ステータス管理 | A-07（+ A-04/A-05 の status 項目） |
| F-04 | 優先度設定 | A-04/A-05 の priority 項目, Q-01 の並び替え |
| F-05 | 期限設定 | A-04/A-05 の dueDate 項目 |
| F-06 | リスト表示 | Q-01 |
| F-07 | カンバンボード表示 | Q-01（status 列分け）, A-07（D&D 時） |
| F-08 | 絞り込み・並び替え | Q-01（`TaskFilter`）, 6.4 のクエリ仕様 |
| F-09 | カレンダー表示 | Q-03 |
| F-10 | タグ・ラベル | Q-06, A-10, A-11, A-12（+ TaskInput.tagIds） |
| F-11 | メモ・詳細欄 | Q-02, A-04/A-05 の note 項目 |
| F-12 | 期限強調表示 | Q-01/Q-03 の due フィルタ + システム設計書 8章（判定はサーバー/UI共通の `lib/date.ts`） |
| F-13 | 完了タスクのアーカイブ | Q-04, A-08, A-09（+ Q-01 の既定条件 `isArchived: false`） |
