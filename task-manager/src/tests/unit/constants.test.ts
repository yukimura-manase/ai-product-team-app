// UT-15〜UT-16: lib/constants.ts の整合性テスト + 期限表示フォーマット
// ステータス・優先度・色の対応表は「単一の真実の源」（システム設計書 2.2）

import { describe, expect, it } from "vitest";
import {
  DEFAULT_TAG_COLOR,
  PRIORITY_COLORS,
  PRIORITY_LABELS,
  PRIORITY_ORDER,
  STATUS_COLORS,
  STATUS_LABELS,
  TAG_COLOR_PRESETS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  tagBadgeClass,
} from "@/lib/constants";
import { formatDueDate } from "@/components/task/due-date-label";

describe("UT-15 constants の整合性", () => {
  it("ステータスは要件どおり4値・定義順（F-03）", () => {
    expect(TASK_STATUSES).toEqual(["TODO", "IN_PROGRESS", "ON_HOLD", "DONE"]);
  });

  it("優先度は3値（F-04）", () => {
    expect(TASK_PRIORITIES).toEqual(["HIGH", "MEDIUM", "LOW"]);
  });

  it("全ステータスにラベル・色が定義されている", () => {
    for (const s of TASK_STATUSES) {
      expect(STATUS_LABELS[s]).toBeTruthy();
      expect(STATUS_COLORS[s].dot).toBeTruthy();
      expect(STATUS_COLORS[s].badge).toBeTruthy();
    }
    expect(STATUS_LABELS).toEqual({
      TODO: "未着手",
      IN_PROGRESS: "進行中",
      ON_HOLD: "保留",
      DONE: "完了",
    });
  });

  it("全優先度にラベル・色が定義されている", () => {
    for (const p of TASK_PRIORITIES) {
      expect(PRIORITY_LABELS[p]).toBeTruthy();
      expect(PRIORITY_COLORS[p].text).toBeTruthy();
    }
    expect(PRIORITY_LABELS).toEqual({ HIGH: "高", MEDIUM: "中", LOW: "低" });
  });

  it("PRIORITY_ORDER は 高 < 中 < 低 の論理順（並び替え用）", () => {
    expect(PRIORITY_ORDER.HIGH).toBeLessThan(PRIORITY_ORDER.MEDIUM);
    expect(PRIORITY_ORDER.MEDIUM).toBeLessThan(PRIORITY_ORDER.LOW);
  });

  it("タグプリセットは8色・hex形式が正しく、既定色はグレー", () => {
    const entries = Object.values(TAG_COLOR_PRESETS);
    expect(entries).toHaveLength(8);
    for (const { hex } of entries) {
      expect(hex).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
    expect(DEFAULT_TAG_COLOR).toBe(TAG_COLOR_PRESETS.gray.hex);
  });

  it("tagBadgeClass: 既知色はプリセットのクラス、大文字小文字は無視、未知色は gray 扱い", () => {
    expect(tagBadgeClass("#3B82F6")).toBe(TAG_COLOR_PRESETS.blue.badge);
    expect(tagBadgeClass("#3b82f6")).toBe(TAG_COLOR_PRESETS.blue.badge);
    expect(tagBadgeClass("#123456")).toBe(TAG_COLOR_PRESETS.gray.badge);
  });
});

describe("UT-16 formatDueDate（期限の相対表示。UIコンポーネント仕様 3.4）", () => {
  const TODAY = "2026-07-19";
  it("今日 / 明日 は相対表記", () => {
    expect(formatDueDate("2026-07-19", TODAY)).toBe("今日");
    expect(formatDueDate("2026-07-20", TODAY)).toBe("明日");
  });
  it("明後日以降・過去日は M/d 表記（同年）", () => {
    expect(formatDueDate("2026-07-21", TODAY)).toBe("7/21");
    expect(formatDueDate("2026-07-14", TODAY)).toBe("7/14");
  });
  it("年跨ぎは yyyy/M/d 表記", () => {
    expect(formatDueDate("2027-01-05", TODAY)).toBe("2027/1/5");
    expect(formatDueDate("2025-12-31", TODAY)).toBe("2025/12/31");
  });
  it("月末→月初の「明日」判定（月跨ぎ境界）", () => {
    expect(formatDueDate("2026-08-01", "2026-07-31")).toBe("明日");
  });
});
