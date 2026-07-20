// 画面向け DTO 型・共通型（API設計書 4章）
// Prisma の生成型は UI 層へ直接露出させない

import type { TaskStatus, TaskPriority } from "@/lib/constants";

// ---------- Server Actions の戻り値統一型（API設計書 2.3） ----------

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | {
      ok: false;
      message: string; // 画面にそのまま表示できる日本語メッセージ
      fieldErrors?: Record<string, string[]>; // 項目別エラー（フォーム表示用）
    };

// ---------- 入力型（Zod スキーマから z.infer で導出したものと互換） ----------

export type ProjectInput = {
  name: string; // 1〜100文字
  description?: string | null; // 最大500文字。空文字は null に正規化
};

export type TaskInput = {
  title: string; // 1〜100文字
  projectId?: number | null; // null = 未所属
  status?: TaskStatus; // 省略時 "TODO"
  priority?: TaskPriority; // 省略時 "MEDIUM"
  dueDate?: string | null; // "YYYY-MM-DD"。null = 期限なし
  tagIds?: number[]; // 省略時 []（全置換方式）
  note?: string | null; // 最大10000文字
};

export type TagInput = {
  name: string; // 1〜30文字、重複不可
  color?: string; // "#RRGGBB"。省略時 "#6B7280"
};

export type DeleteProjectOptions = {
  mode: "cascade" | "detach"; // DB設計書 6.1
};

// ---------- 絞り込み・並び替え（URLクエリ ⇔ Q-01。システム設計書 5.1） ----------

export type TaskSortKey = "dueDate" | "priority" | "createdAt" | "updatedAt";
export type DueFilter = "overdue" | "today" | "week" | "none";

export type TaskFilter = {
  projectId?: number | "none"; // "none" = 未所属のみ（URLでは project=none）
  statuses?: TaskStatus[]; // OR 条件
  priorities?: TaskPriority[]; // OR 条件
  tagIds?: number[]; // いずれかを持つ（OR）
  due?: DueFilter; // 期限フィルタ
  keyword?: string; // Could（F-08）。MVPでは未実装で可
  sort?: TaskSortKey; // 既定 "dueDate"（期限が近い順）
  order?: "asc" | "desc"; // 既定 "asc"
};

// ---------- 出力型（DTO） ----------

export type TagDto = {
  id: number;
  name: string;
  color: string; // "#RRGGBB"
  taskCount?: number; // Q-06 のみ設定
};

export type TaskListItem = {
  id: number;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null; // "YYYY-MM-DD"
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

// S-08 アーカイブ一覧用（完了日時の表示に使用。Q-04）
export type ArchivedTaskItem = TaskListItem & {
  completedAt: Date | null;
};

export type ProjectWithCount = {
  id: number;
  name: string;
  description: string | null;
  taskCount: number; // 未アーカイブタスク件数
  archivedTaskCount: number; // アーカイブ済みタスク件数（削除ダイアログの影響表示用。BUG-01）
  createdAt: Date;
  updatedAt: Date;
};
