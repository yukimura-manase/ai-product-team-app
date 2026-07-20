// UT-01〜UT-08: lib/date.ts 期限判定ユーティリティの境界値テスト
// 仕様: システム設計書 8章（8.2 判定関数仕様 / 8.3 境界値の確定表）

import { describe, expect, it } from "vitest";
import {
  getCurrentMonth,
  getDueState,
  getEndOfThisWeek,
  getMonthRange,
  getToday,
  isDueThisWeek,
  isDueToday,
  isOverdue,
  type DueCheckTask,
} from "@/lib/date";

// 設計書 8.3 の基準日: 2026-07-19（日曜）
const TODAY = "2026-07-19";

function task(
  dueDate: string | null,
  status: DueCheckTask["status"] = "TODO",
  isArchived = false,
): DueCheckTask {
  return { dueDate, status, isArchived };
}

describe("UT-01 getToday", () => {
  it("ローカルTZの現在日付を yyyy-MM-dd で返す", () => {
    expect(getToday(new Date(2026, 6, 19, 0, 0, 0))).toBe("2026-07-19");
  });
  it("23:59:59 でも同じ日付（日付境界はローカル 00:00）", () => {
    expect(getToday(new Date(2026, 6, 19, 23, 59, 59))).toBe("2026-07-19");
  });
  it("翌日 00:00:00 で日付が切り替わる", () => {
    expect(getToday(new Date(2026, 6, 20, 0, 0, 0))).toBe("2026-07-20");
  });
});

describe("UT-02 getEndOfThisWeek（月曜始まり・今週の日曜を返す）", () => {
  it("日曜（2026-07-19）の週末はその日自身", () => {
    expect(getEndOfThisWeek("2026-07-19")).toBe("2026-07-19");
  });
  it("月曜（2026-07-13）の週末は 2026-07-19", () => {
    expect(getEndOfThisWeek("2026-07-13")).toBe("2026-07-19");
  });
  it("翌週月曜（2026-07-20）の週末は 2026-07-26（週跨ぎ）", () => {
    expect(getEndOfThisWeek("2026-07-20")).toBe("2026-07-26");
  });
});

describe("UT-03 isOverdue（期限切れ判定）", () => {
  it("昨日期限・未完了 → true", () => {
    expect(isOverdue(task("2026-07-18"), TODAY)).toBe(true);
  });
  it("本日期限 → false（当日は期限切れではない）", () => {
    expect(isOverdue(task("2026-07-19"), TODAY)).toBe(false);
  });
  it("明日期限 → false", () => {
    expect(isOverdue(task("2026-07-20"), TODAY)).toBe(false);
  });
  it("期限切れでも DONE → false（F-12: 完了は強調対象外）", () => {
    expect(isOverdue(task("2026-07-18", "DONE"), TODAY)).toBe(false);
  });
  it("期限切れでもアーカイブ済み → false（F-12）", () => {
    expect(isOverdue(task("2026-07-18", "TODO", true), TODAY)).toBe(false);
  });
  it("期限なし → false", () => {
    expect(isOverdue(task(null), TODAY)).toBe(false);
  });
  it("年跨ぎ・月跨ぎの過去日も文字列比較で正しく判定", () => {
    expect(isOverdue(task("2025-12-31"), TODAY)).toBe(true);
    expect(isOverdue(task("2026-06-30"), TODAY)).toBe(true);
  });
});

describe("UT-04 isDueToday（本日期限判定）", () => {
  it("本日期限・未完了 → true", () => {
    expect(isDueToday(task("2026-07-19", "IN_PROGRESS"), TODAY)).toBe(true);
  });
  it("昨日 / 明日 → false", () => {
    expect(isDueToday(task("2026-07-18"), TODAY)).toBe(false);
    expect(isDueToday(task("2026-07-20"), TODAY)).toBe(false);
  });
  it("本日期限でも DONE / アーカイブ済み → false", () => {
    expect(isDueToday(task("2026-07-19", "DONE"), TODAY)).toBe(false);
    expect(isDueToday(task("2026-07-19", "TODO", true), TODAY)).toBe(false);
  });
  it("期限なし → false", () => {
    expect(isDueToday(task(null), TODAY)).toBe(false);
  });
});

describe("UT-05 isDueThisWeek（今週判定・週跨ぎ境界）", () => {
  it("今日が日曜のとき「今週」は今日のみ該当（設計書 8.3）", () => {
    expect(isDueThisWeek(task("2026-07-19"), TODAY)).toBe(true);
  });
  it("翌週月曜（2026-07-20）は含まない（週跨ぎ境界）", () => {
    expect(isDueThisWeek(task("2026-07-20"), TODAY)).toBe(false);
  });
  it("期限切れ（昨日）は含まない", () => {
    expect(isDueThisWeek(task("2026-07-18"), TODAY)).toBe(false);
  });
  it("水曜基準: 今日〜日曜は true、翌週月曜は false", () => {
    const wed = "2026-07-15";
    expect(isDueThisWeek(task("2026-07-15"), wed)).toBe(true);
    expect(isDueThisWeek(task("2026-07-19"), wed)).toBe(true);
    expect(isDueThisWeek(task("2026-07-20"), wed)).toBe(false);
  });
  it("DONE / アーカイブ済み / 期限なし → false", () => {
    expect(isDueThisWeek(task("2026-07-19", "DONE"), TODAY)).toBe(false);
    expect(isDueThisWeek(task("2026-07-19", "TODO", true), TODAY)).toBe(false);
    expect(isDueThisWeek(task(null), TODAY)).toBe(false);
  });
});

describe("UT-06 getDueState（設計書 8.3 境界値確定表の全行）", () => {
  it.each([
    ["2026-07-18", "TODO", false, "overdue"], // 昨日=期限切れ
    ["2026-07-19", "IN_PROGRESS", false, "today"], // 当日は期限切れではない
    ["2026-07-20", "TODO", false, "normal"], // 明日
    ["2026-07-18", "DONE", false, "normal"], // 完了は強調対象外
    ["2026-07-18", "TODO", true, "normal"], // アーカイブ済みは強調対象外
    [null, "TODO", false, "none"], // 期限なし
  ] as const)(
    "dueDate=%s status=%s isArchived=%s → %s",
    (dueDate, status, isArchived, expected) => {
      expect(getDueState({ dueDate, status, isArchived }, TODAY)).toBe(expected);
    },
  );

  it("優先順: overdue > today（期限切れが優先される）", () => {
    expect(getDueState(task("2026-07-01"), TODAY)).toBe("overdue");
  });
  it("DONE かつ期限なし → none", () => {
    expect(getDueState(task(null, "DONE"), TODAY)).toBe("none");
  });
});

describe("UT-07 getMonthRange（カレンダー月範囲）", () => {
  it("31日月 / 30日月", () => {
    expect(getMonthRange("2026-07")).toEqual({ start: "2026-07-01", end: "2026-07-31" });
    expect(getMonthRange("2026-06")).toEqual({ start: "2026-06-01", end: "2026-06-30" });
  });
  it("平年2月は28日・閏年2月は29日", () => {
    expect(getMonthRange("2026-02").end).toBe("2026-02-28");
    expect(getMonthRange("2024-02").end).toBe("2024-02-29");
  });
  it("12月（年末境界）", () => {
    expect(getMonthRange("2026-12")).toEqual({ start: "2026-12-01", end: "2026-12-31" });
  });
});

describe("UT-08 getCurrentMonth", () => {
  it("yyyy-MM で返す", () => {
    expect(getCurrentMonth(new Date(2026, 6, 19))).toBe("2026-07");
    expect(getCurrentMonth(new Date(2026, 0, 1))).toBe("2026-01");
  });
});
