// E2E-26〜28: 完了タスクのアーカイブ / 復元（F-13）

import { expect, test } from "playwright/test";
import { T, resetDb } from "./helpers/db";

test.beforeEach(async () => {
  resetDb();
});

test("E2E-26 アーカイブ: 完了タスクを詳細パネルからアーカイブすると一覧から消えアーカイブ一覧に載る", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("tbody tr", { hasText: T.done }).locator("td").first().click();
  const panel = page.getByRole("dialog");
  const archiveButton = panel.getByRole("button", { name: "アーカイブ" });
  await expect(archiveButton).toBeEnabled(); // 完了タスクなので押せる
  await archiveButton.click();

  await expect(page.getByText("アーカイブしました")).toBeVisible();
  await expect(page.locator("tbody tr", { hasText: T.done })).toBeHidden(); // 通常一覧から除外

  await page.goto("/archive");
  await expect(page.locator("tbody tr", { hasText: T.done })).toBeVisible();
});

test("E2E-27 アーカイブ解除: 「戻す」で通常一覧に復帰しデータは失われない", async ({ page }) => {
  await page.goto("/archive");
  const row = page.locator("tbody tr", { hasText: T.archived });
  await expect(row).toBeVisible();
  await row.getByRole("button", { name: "戻す" }).click();

  await expect(page.getByText("アーカイブを解除しました")).toBeVisible();
  await expect(page.locator("tbody tr", { hasText: T.archived })).toBeHidden();

  // 通常一覧に完了状態のまま復帰している
  await page.goto("/");
  const restored = page.locator("tbody tr", { hasText: T.archived });
  await expect(restored).toBeVisible();
  await expect(restored.getByLabel("ステータスを変更")).toContainText("完了");
});

test("E2E-28 未完了タスクはアーカイブできない（ボタンが無効）", async ({ page }) => {
  await page.goto("/");
  await page.locator("tbody tr", { hasText: T.tomorrow }).locator("td").first().click(); // TODO のタスク
  const panel = page.getByRole("dialog");
  await expect(panel.getByRole("button", { name: "アーカイブ" })).toBeDisabled();
});
