// E2E-29〜30: 期限強調表示（F-12）
// 期限切れ=赤系 / 本日=橙系 / 完了・アーカイブ済みは強調しない — リスト・カンバン・カレンダーで一貫

import { expect, test } from "playwright/test";
import { T, resetDb } from "./helpers/db";

test.beforeEach(async () => {
  resetDb();
});

test("E2E-29 リスト: 期限切れ行は赤系・本日期限行は橙系で強調され、完了行は強調されない", async ({
  page,
}) => {
  await page.goto("/");

  const overdueRow = page.locator("tbody tr", { hasText: T.overdue });
  await expect(overdueRow).toHaveClass(/border-l-red-500/);
  await expect(overdueRow).toHaveClass(/bg-red-50/);

  const todayRow = page.locator("tbody tr", { hasText: T.today });
  await expect(todayRow).toHaveClass(/border-l-orange-400/);
  await expect(todayRow).toHaveClass(/bg-orange-50/);

  // 完了タスク（期限は過去日）は強調対象外
  const doneRow = page.locator("tbody tr", { hasText: T.done });
  await expect(doneRow).not.toHaveClass(/bg-red-50/);
  await expect(doneRow).not.toHaveClass(/border-l-red-500/);

  // 通常期限（明日）の行も強調されない
  const normalRow = page.locator("tbody tr", { hasText: T.tomorrow });
  await expect(normalRow).not.toHaveClass(/bg-red-50|bg-orange-50/);
});

test("E2E-30 カンバン・カレンダーでも同じ強調ルールが適用される（3表示の一貫性）", async ({
  page,
}) => {
  // カンバンカード
  await page.goto("/board");
  const overdueCard = page
    .locator('[data-status="TODO"] div.cursor-grab > div')
    .filter({ hasText: T.overdue });
  await expect(overdueCard).toHaveClass(/border-l-red-500/);
  const todayCard = page
    .locator('[data-status="IN_PROGRESS"] div.cursor-grab > div')
    .filter({ hasText: T.today });
  await expect(todayCard).toHaveClass(/border-l-orange-400/);
  const doneCard = page
    .locator('[data-status="DONE"] div.cursor-grab > div')
    .filter({ hasText: T.done });
  await expect(doneCard).not.toHaveClass(/border-l-red-500/);

  // カレンダーのタスクバー
  await page.goto("/calendar");
  await expect(page.getByRole("button", { name: T.overdue })).toHaveClass(/bg-red-600/);
  await expect(page.getByRole("button", { name: T.today })).toHaveClass(/bg-orange-100/);
  await expect(page.getByRole("button", { name: T.done })).toHaveClass(/line-through/);
});
