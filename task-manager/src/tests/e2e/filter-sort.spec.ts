// E2E-06〜11: 絞り込み・並び替え（F-08, F-10, F-06）

import { expect, test } from "playwright/test";
import { P, T, resetDb } from "./helpers/db";

test.beforeEach(async ({ page }) => {
  resetDb();
  await page.goto("/");
});

test("E2E-06 ステータス絞り込み: 未着手のみ表示され、適用中チップ・条件クリアが機能する", async ({
  page,
}) => {
  await page.getByRole("button", { name: "ステータス" }).click();
  await page.getByRole("dialog").getByText("未着手", { exact: true }).click();
  await expect(page).toHaveURL(/status=TODO/);
  await page.keyboard.press("Escape"); // ポップオーバーを閉じる

  await expect(page.locator("tbody tr", { hasText: T.overdue })).toBeVisible();
  await expect(page.locator("tbody tr", { hasText: T.tomorrow })).toBeVisible();
  await expect(page.locator("tbody tr", { hasText: T.noDue })).toBeVisible();
  await expect(page.locator("tbody tr", { hasText: T.today })).toBeHidden(); // IN_PROGRESS
  await expect(page.locator("tbody tr", { hasText: T.done })).toBeHidden(); // DONE

  // 適用中チップと条件クリア
  await expect(page.getByText("ステータス: 未着手")).toBeVisible();
  await page.getByRole("button", { name: "条件クリア" }).click();
  await expect(page).not.toHaveURL(/status=/);
  await expect(page.locator("tbody tr", { hasText: T.today })).toBeVisible();
});

test("E2E-07 期限絞り込み: 「期限切れ」で未完了の期限切れタスクのみ表示（F-08/F-12）", async ({
  page,
}) => {
  await page.getByLabel("期限で絞り込み").click();
  await page.getByRole("option", { name: "期限切れ" }).click();
  await expect(page).toHaveURL(/due=overdue/);

  await expect(page.locator("tbody tr", { hasText: T.overdue })).toBeVisible();
  await expect(page.locator("tbody tr", { hasText: T.done })).toBeHidden(); // 完了は除外
  await expect(page.locator("tbody tr", { hasText: T.today })).toBeHidden();
  await expect(page.locator("tbody tr")).toHaveCount(1);
});

test("E2E-08 タグ絞り込み: 指定タグ付きタスクのみ表示（F-10）", async ({ page }) => {
  await page.getByRole("button", { name: "タグ" }).click();
  await page.getByRole("dialog").getByText("会議", { exact: true }).click();
  await expect(page).toHaveURL(/tag=1/);
  await page.keyboard.press("Escape");

  await expect(page.locator("tbody tr", { hasText: T.today })).toBeVisible(); // 会議タグ付き
  await expect(page.locator("tbody tr")).toHaveCount(1);
});

test("E2E-09 並び替え: 優先度が高い順で 高 → 中 → 低 の順になる", async ({ page }) => {
  await page.getByLabel("並び替え").click();
  await page.getByRole("option", { name: "優先度が高い順" }).click();
  await expect(page).toHaveURL(/sort=priority/);

  const titles = await page.locator("tbody tr td:first-child").allInnerTexts();
  // HIGH: A / MEDIUM: B, C, F / LOW: D, E
  expect(titles[0]).toContain(T.overdue); // 唯一の HIGH が先頭
  const lowIndexes = [titles.findIndex((t) => t.includes(T.nextWeek)), titles.findIndex((t) => t.includes(T.noDue))];
  for (const i of lowIndexes) {
    expect(i).toBeGreaterThanOrEqual(titles.length - 2); // LOW は末尾2件
  }
});

test("E2E-10 既定の並び順: 期限が近い順（期限なしは末尾）", async ({ page }) => {
  const titles = await page.locator("tbody tr td:first-child").allInnerTexts();
  expect(titles[0]).toContain(T.done); // 期限 D-3 が最古
  expect(titles[1]).toContain(T.overdue); // D-2
  expect(titles[titles.length - 1]).toContain(T.noDue); // 期限なしは末尾
});

test("E2E-11 プロジェクト絞り込み: サイドバーのプロジェクトをクリックで一覧・ヘッダーが切り替わる", async ({
  page,
}) => {
  await page.locator("aside").getByRole("link", { name: P.product }).click();
  await expect(page).toHaveURL(/project=1/);

  await expect(page.locator("tbody tr", { hasText: T.overdue })).toBeVisible();
  await expect(page.locator("tbody tr", { hasText: T.today })).toBeVisible();
  await expect(page.locator("tbody tr", { hasText: T.tomorrow })).toBeHidden(); // P2 のタスク
  await expect(page.getByRole("heading", { name: `リスト — ${P.product}` })).toBeVisible();
});
