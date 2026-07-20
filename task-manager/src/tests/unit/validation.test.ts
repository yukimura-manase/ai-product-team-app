// UT-09〜UT-14: lib/validation/ Zod スキーマのテスト
// 仕様: システム設計書 7章（バリデーション方針）/ API設計書 6章
// フォーム入力 = 失敗時エラー、URLクエリ = 失敗させず既定値フォールバック（設計書 7.2）

import { describe, expect, it } from "vitest";
import { getCurrentMonth } from "@/lib/date";
import {
  parseMonthParam,
  parseTaskFilter,
  parseTaskIdParam,
  taskInputSchema,
  taskStatusSchema,
} from "@/lib/validation/task";
import { deleteProjectOptionsSchema, projectInputSchema } from "@/lib/validation/project";
import { tagInputSchema } from "@/lib/validation/tag";

const validTask = { title: "テストタスク" };

describe("UT-09 taskInputSchema（タスク入力検証）", () => {
  it("タイトルのみで有効（他項目は既定値: TODO / MEDIUM / 期限なし / タグなし）", () => {
    const r = taskInputSchema.safeParse(validTask);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.status).toBe("TODO");
      expect(r.data.priority).toBe("MEDIUM");
      expect(r.data.dueDate).toBeNull();
      expect(r.data.projectId).toBeNull();
      expect(r.data.tagIds).toEqual([]);
      expect(r.data.note).toBeNull();
    }
  });

  it("タイトル空 / 空白のみ → エラー（必須）", () => {
    expect(taskInputSchema.safeParse({ title: "" }).success).toBe(false);
    expect(taskInputSchema.safeParse({ title: "   " }).success).toBe(false);
  });

  it("タイトル100文字 OK / 101文字 NG（最大長境界）", () => {
    expect(taskInputSchema.safeParse({ title: "あ".repeat(100) }).success).toBe(true);
    expect(taskInputSchema.safeParse({ title: "あ".repeat(101) }).success).toBe(false);
  });

  it("タイトルは trim される", () => {
    const r = taskInputSchema.safeParse({ title: "  ABC  " });
    expect(r.success && r.data.title).toBe("ABC");
  });

  it("期限: YYYY-MM-DD は OK / スラッシュ区切り・非日付文字列は NG", () => {
    expect(taskInputSchema.safeParse({ ...validTask, dueDate: "2026-07-19" }).success).toBe(true);
    expect(taskInputSchema.safeParse({ ...validTask, dueDate: "2026/07/19" }).success).toBe(false);
    expect(taskInputSchema.safeParse({ ...validTask, dueDate: "not-a-date" }).success).toBe(false);
  });

  it("期限: 存在しない日付（2026-02-30 / 2026-13-01）は NG", () => {
    expect(taskInputSchema.safeParse({ ...validTask, dueDate: "2026-02-30" }).success).toBe(false);
    expect(taskInputSchema.safeParse({ ...validTask, dueDate: "2026-13-01" }).success).toBe(false);
  });

  it("期限: 空文字は null（期限なし）に正規化", () => {
    const r = taskInputSchema.safeParse({ ...validTask, dueDate: "" });
    expect(r.success && r.data.dueDate).toBeNull();
  });

  it("ステータス / 優先度: 不正値は NG", () => {
    expect(taskInputSchema.safeParse({ ...validTask, status: "DOING" }).success).toBe(false);
    expect(taskInputSchema.safeParse({ ...validTask, priority: "MID" }).success).toBe(false);
  });

  it("tagIds は重複除去され、0 以下・非整数は NG", () => {
    const r = taskInputSchema.safeParse({ ...validTask, tagIds: [1, 2, 1] });
    expect(r.success && r.data.tagIds).toEqual([1, 2]);
    expect(taskInputSchema.safeParse({ ...validTask, tagIds: [0] }).success).toBe(false);
    expect(taskInputSchema.safeParse({ ...validTask, tagIds: [1.5] }).success).toBe(false);
  });

  it("メモ 10000文字 OK / 10001文字 NG、空文字は null", () => {
    expect(
      taskInputSchema.safeParse({ ...validTask, note: "a".repeat(10000) }).success,
    ).toBe(true);
    expect(
      taskInputSchema.safeParse({ ...validTask, note: "a".repeat(10001) }).success,
    ).toBe(false);
    const r = taskInputSchema.safeParse({ ...validTask, note: "  " });
    expect(r.success && r.data.note).toBeNull();
  });

  it("taskStatusSchema: 4値のみ許可", () => {
    for (const s of ["TODO", "IN_PROGRESS", "ON_HOLD", "DONE"]) {
      expect(taskStatusSchema.safeParse(s).success).toBe(true);
    }
    expect(taskStatusSchema.safeParse("ARCHIVED").success).toBe(false);
  });
});

describe("UT-10 projectInputSchema（プロジェクト入力検証）", () => {
  it("名称必須・100文字境界", () => {
    expect(projectInputSchema.safeParse({ name: "" }).success).toBe(false);
    expect(projectInputSchema.safeParse({ name: "P".repeat(100) }).success).toBe(true);
    expect(projectInputSchema.safeParse({ name: "P".repeat(101) }).success).toBe(false);
  });
  it("説明は任意（空文字→null）・500文字境界", () => {
    const r = projectInputSchema.safeParse({ name: "P", description: "" });
    expect(r.success && r.data.description).toBeNull();
    expect(
      projectInputSchema.safeParse({ name: "P", description: "a".repeat(500) }).success,
    ).toBe(true);
    expect(
      projectInputSchema.safeParse({ name: "P", description: "a".repeat(501) }).success,
    ).toBe(false);
  });
  it("削除オプションは cascade / detach のみ", () => {
    expect(deleteProjectOptionsSchema.safeParse({ mode: "cascade" }).success).toBe(true);
    expect(deleteProjectOptionsSchema.safeParse({ mode: "detach" }).success).toBe(true);
    expect(deleteProjectOptionsSchema.safeParse({ mode: "all" }).success).toBe(false);
  });
});

describe("UT-11 tagInputSchema（タグ入力検証）", () => {
  it("名称必須・30文字境界", () => {
    expect(tagInputSchema.safeParse({ name: "" }).success).toBe(false);
    expect(tagInputSchema.safeParse({ name: "t".repeat(30) }).success).toBe(true);
    expect(tagInputSchema.safeParse({ name: "t".repeat(31) }).success).toBe(false);
  });
  it("色は #RRGGBB 形式のみ。省略時は既定色 #6B7280", () => {
    expect(tagInputSchema.safeParse({ name: "t", color: "#3B82F6" }).success).toBe(true);
    expect(tagInputSchema.safeParse({ name: "t", color: "red" }).success).toBe(false);
    expect(tagInputSchema.safeParse({ name: "t", color: "#FFF" }).success).toBe(false);
    const r = tagInputSchema.safeParse({ name: "t" });
    expect(r.success && r.data.color).toBe("#6B7280");
  });
});

describe("UT-12 parseTaskFilter（URLクエリ: 不正値は既定値へフォールバック）", () => {
  it("空クエリ → 既定値（絞り込みなし・sort=dueDate・order=asc）", () => {
    const f = parseTaskFilter({});
    expect(f).toEqual({
      projectId: undefined,
      statuses: undefined,
      priorities: undefined,
      tagIds: undefined,
      due: undefined,
      keyword: undefined,
      sort: "dueDate",
      order: "asc",
    });
  });

  it("正常値はそのまま解釈される（複数値のカンマ区切り含む）", () => {
    const f = parseTaskFilter({
      project: "3",
      status: "TODO,IN_PROGRESS",
      priority: "HIGH",
      tag: "1,2",
      due: "overdue",
      sort: "priority",
      order: "desc",
    });
    expect(f.projectId).toBe(3);
    expect(f.statuses).toEqual(["TODO", "IN_PROGRESS"]);
    expect(f.priorities).toEqual(["HIGH"]);
    expect(f.tagIds).toEqual([1, 2]);
    expect(f.due).toBe("overdue");
    expect(f.sort).toBe("priority");
    expect(f.order).toBe("desc");
  });

  it("project=none（未所属）を許容、非数値は undefined に丸める", () => {
    expect(parseTaskFilter({ project: "none" }).projectId).toBe("none");
    expect(parseTaskFilter({ project: "abc" }).projectId).toBeUndefined();
    expect(parseTaskFilter({ project: "-1" }).projectId).toBeUndefined();
  });

  it("status: 不正値のみ除外して有効値を残す。全て不正なら undefined", () => {
    expect(parseTaskFilter({ status: "TODO,BOGUS" }).statuses).toEqual(["TODO"]);
    expect(parseTaskFilter({ status: "BOGUS,XXX" }).statuses).toBeUndefined();
  });

  it("tag: 正の整数のみ残す", () => {
    expect(parseTaskFilter({ tag: "1,x,-2,0" }).tagIds).toEqual([1]);
    expect(parseTaskFilter({ tag: "x" }).tagIds).toBeUndefined();
  });

  it("due / sort / order の不正値は既定値へフォールバック（URL手書きでも壊れない）", () => {
    expect(parseTaskFilter({ due: "yesterday" }).due).toBeUndefined();
    expect(parseTaskFilter({ sort: "title" }).sort).toBe("dueDate");
    expect(parseTaskFilter({ order: "up" }).order).toBe("asc");
  });

  it("配列で渡された場合は先頭のみ採用（?status=a&status=b 対策）", () => {
    expect(parseTaskFilter({ status: ["TODO", "DONE"] }).statuses).toEqual(["TODO"]);
  });

  it("q: 空白のみは undefined、100文字超は丸める", () => {
    expect(parseTaskFilter({ q: "  " }).keyword).toBeUndefined();
    expect(parseTaskFilter({ q: "検索" }).keyword).toBe("検索");
    expect(parseTaskFilter({ q: "a".repeat(101) }).keyword).toBeUndefined();
  });
});

describe("UT-13 parseMonthParam（カレンダー month クエリ）", () => {
  it("YYYY-MM はそのまま", () => {
    expect(parseMonthParam({ month: "2026-01" })).toBe("2026-01");
    expect(parseMonthParam({ month: "2026-12" })).toBe("2026-12");
  });
  it("不正値（13月・形式違い）・未指定は当月にフォールバック", () => {
    const current = getCurrentMonth();
    expect(parseMonthParam({ month: "2026-13" })).toBe(current);
    expect(parseMonthParam({ month: "2026-00" })).toBe(current);
    expect(parseMonthParam({ month: "202607" })).toBe(current);
    expect(parseMonthParam({})).toBe(current);
  });
});

describe("UT-14 parseTaskIdParam（詳細パネル task クエリ）", () => {
  it("正の整数は数値化", () => {
    expect(parseTaskIdParam({ task: "5" })).toBe(5);
  });
  it("不正値（非数値・負数・0・小数）は undefined（パネル閉）", () => {
    expect(parseTaskIdParam({ task: "abc" })).toBeUndefined();
    expect(parseTaskIdParam({ task: "-1" })).toBeUndefined();
    expect(parseTaskIdParam({ task: "0" })).toBeUndefined();
    expect(parseTaskIdParam({ task: "1.5" })).toBeUndefined();
    expect(parseTaskIdParam({})).toBeUndefined();
  });
});
