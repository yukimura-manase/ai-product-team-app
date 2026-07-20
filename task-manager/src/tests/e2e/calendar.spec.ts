// E2E-15〜17: カレンダー表示（F-09, F-12）

import { expect, test } from "playwright/test";
import { T, currentMonth, resetDb } from "./helpers/db";

function headingOf(month: string): string {
  const [y, m] = month.split("-");
  return `${y}年 ${Number(m)}月`;
}

test.beforeEach(async ({ page }) => {
  resetDb();
  await page.goto("/calendar");
});

test("E2E-15 月間カレンダー: 当月見出しと期限付きタスクが表示され、期限なしは表示されない", async ({
  page,
}) => {
  await expect(
    page.getByRole("heading", { name: headingOf(currentMonth()) }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: T.today })).toBeVisible(); // 本日期限
  await expect(page.getByRole("button", { name: T.overdue })).toBeVisible(); // 期限切れ(D-2)
  await expect(page.getByText(T.noDue)).toBeHidden(); // 期限なしはカレンダーに出ない
  await expect(page.getByText(T.archived)).toBeHidden(); // アーカイブ済みも出ない
});

test("E2E-16 月移動: 前月・翌月へ移動でき「今日に戻る」で当月へ復帰する", async ({ page }) => {
  await page.getByRole("button", { name: "前月" }).click();
  await expect(page).toHaveURL(new RegExp(`month=${currentMonth(-1)}`));
  await expect(
    page.getByRole("heading", { name: headingOf(currentMonth(-1)) }),
  ).toBeVisible();

  await page.getByRole("button", { name: "翌月" }).click();
  await expect(
    page.getByRole("heading", { name: headingOf(currentMonth()) }),
  ).toBeVisible();
  await page.getByRole("button", { name: "翌月" }).click();
  await expect(
    page.getByRole("heading", { name: headingOf(currentMonth(1)) }),
  ).toBeVisible();

  await page.getByRole("button", { name: "今日に戻る" }).click();
  await expect(
    page.getByRole("heading", { name: headingOf(currentMonth()) }),
  ).toBeVisible();
  await expect(page).not.toHaveURL(/month=/);
});

test("E2E-17 カレンダーのタスククリックで詳細パネルが開く", async ({ page }) => {
  await page.getByRole("button", { name: T.today }).click();
  await expect(page).toHaveURL(/task=2/);
  await expect(page.getByRole("dialog").getByText(T.today)).toBeVisible();
});
