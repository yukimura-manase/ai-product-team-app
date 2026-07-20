// E2E 用 DB ヘルパー
// - backupDb / restoreDb: 既存の data/app.db（シードデータ）を退避・復元し、破壊しない
// - resetDb: 各テスト前に DB を既知のフィクスチャ状態へ戻す（better-sqlite3 で直接操作）

import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

/** アプリ実体と同じ DB ファイル（lib/db.ts は cwd/../data/app.db 固定のため、ここを使う） */
export const DB_PATH = path.resolve(process.cwd(), "..", "data", "app.db");

/** 退避先（プロジェクト外の一時領域。テスト成果物と分離） */
const BACKUP_PATH = path.join(
  "/private/tmp/claude-501/-Users-emuni-masahiro-Desktop-ai-product-team-app/be52d719-25d2-429a-8097-b8655ffeeab2/scratchpad",
  "app.db.e2e-backup",
);

/** 元 DB を退避する。既に退避済み（前回異常終了等）なら上書きしない */
export function backupDb(): void {
  fs.mkdirSync(path.dirname(BACKUP_PATH), { recursive: true });
  if (!fs.existsSync(BACKUP_PATH)) {
    fs.copyFileSync(DB_PATH, BACKUP_PATH);
  }
}

/** 退避した元 DB を書き戻し、WAL/SHM の残骸を消す */
export function restoreDb(): void {
  if (fs.existsSync(BACKUP_PATH)) {
    fs.copyFileSync(BACKUP_PATH, DB_PATH);
    fs.rmSync(BACKUP_PATH);
  }
  for (const suffix of ["-wal", "-shm"]) {
    const p = DB_PATH + suffix;
    if (fs.existsSync(p)) fs.rmSync(p);
  }
}

/** 今日から offset 日後の "YYYY-MM-DD"（ローカルTZ） */
export function ymd(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

/** 当月 "YYYY-MM"（ローカルTZ） */
export function currentMonth(offsetMonths = 0): string {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + offsetMonths);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** フィクスチャのタイトル定数（テストから参照） */
export const T = {
  overdue: "期限切れタスクA",
  today: "本日期限タスクB",
  tomorrow: "明日期限タスクC",
  nextWeek: "来週以降タスクD",
  noDue: "期限なしタスクE",
  done: "完了済みタスクF",
  archived: "アーカイブ済みタスクG",
} as const;

export const P = { product: "新製品企画", kaizen: "社内改善" } as const;
export const TAGS = { meeting: "会議", docs: "資料作成", check: "要確認" } as const;

/**
 * DB を既知状態へリセットする。
 * プロジェクト2 / タグ3 / タスク7（期限切れ・本日・明日・来週・期限なし・完了・アーカイブ済み）
 */
export function resetDb(): void {
  const db = new Database(DB_PATH);
  try {
    db.pragma("busy_timeout = 10000");
    const nowMs = Date.now();
    const iso = (hoursAgo: number) => new Date(nowMs - hoursAgo * 3_600_000).toISOString();

    const run = db.transaction(() => {
      db.exec(
        "DELETE FROM TaskTag; DELETE FROM Task; DELETE FROM Tag; DELETE FROM Project;" +
          "DELETE FROM sqlite_sequence WHERE name IN ('Task','Tag','Project');",
      );

      const insProject = db.prepare(
        "INSERT INTO Project (id, name, description, createdAt, updatedAt) VALUES (?,?,?,?,?)",
      );
      insProject.run(1, P.product, "新製品の企画・準備", iso(100), iso(100));
      insProject.run(2, P.kaizen, "業務改善タスク", iso(99), iso(99));

      const insTag = db.prepare("INSERT INTO Tag (id, name, color) VALUES (?,?,?)");
      insTag.run(1, TAGS.meeting, "#3B82F6");
      insTag.run(2, TAGS.docs, "#22C55E");
      insTag.run(3, TAGS.check, "#EF4444");

      const insTask = db.prepare(
        `INSERT INTO Task
           (id, title, status, priority, dueDate, note, isArchived, completedAt, projectId, createdAt, updatedAt)
         VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      );
      // id, title, status, priority, dueDate, note, isArchived, completedAt, projectId, createdAt(時間差で作成順を固定)
      insTask.run(1, T.overdue, "TODO", "HIGH", ymd(-2), "期限切れの検証用", 0, null, 1, iso(70), iso(70));
      insTask.run(2, T.today, "IN_PROGRESS", "MEDIUM", ymd(0), null, 0, null, 1, iso(60), iso(60));
      insTask.run(3, T.tomorrow, "TODO", "MEDIUM", ymd(1), null, 0, null, 2, iso(50), iso(50));
      insTask.run(4, T.nextWeek, "ON_HOLD", "LOW", ymd(8), null, 0, null, 2, iso(40), iso(40));
      insTask.run(5, T.noDue, "TODO", "LOW", null, null, 0, null, null, iso(30), iso(30));
      insTask.run(6, T.done, "DONE", "MEDIUM", ymd(-3), null, 0, iso(24), 2, iso(20), iso(20));
      insTask.run(7, T.archived, "DONE", "MEDIUM", ymd(-10), null, 1, iso(120), 1, iso(10), iso(10));

      const insTaskTag = db.prepare("INSERT INTO TaskTag (taskId, tagId) VALUES (?,?)");
      insTaskTag.run(1, 3); // A ← 要確認
      insTaskTag.run(2, 1); // B ← 会議
      insTaskTag.run(4, 2); // D ← 資料作成
      insTaskTag.run(7, 2); // G ← 資料作成
    });
    run();
  } finally {
    db.close();
  }
}
