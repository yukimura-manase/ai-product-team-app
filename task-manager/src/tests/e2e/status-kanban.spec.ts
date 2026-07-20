// E2E-12〜14: ステータス管理・カンバンボード（F-03, F-07）

import { expect, test, type Page } from "playwright/test";
import { T, resetDb } from "./helpers/db";

test.beforeEach(async () => {
  resetDb();
});

test("E2E-12 一覧の行内セレクトでステータスを変更でき、リロード後も保持される（F-03）", async ({
  page,
}) => {
  await page.goto("/");
  const row = page.locator("tbody tr", { hasText: T.overdue });
  await row.getByLabel("ステータスを変更").click();
  await page.getByRole("option", { name: "進行中" }).click();

  await expect(page.getByText("ステータスを「進行中」に変更しました")).toBeVisible();
  await expect(row.getByLabel("ステータスを変更")).toContainText("進行中");

  await page.reload();
  await expect(
    page.locator("tbody tr", { hasText: T.overdue }).getByLabel("ステータスを変更"),
  ).toContainText("進行中");
});

/** dnd-kit(PointerSensor, distance:8) 向けのドラッグ操作 */
async function dragTo(page: Page, sourceText: string, targetStatus: string): Promise<void> {
  const card = page
    .locator(`[data-status="TODO"]`)
    .locator("div.cursor-grab", { hasText: sourceText });
  const target = page.locator(`[data-status="${targetStatus}"]`);
  const from = await card.boundingBox();
  const to = await target.boundingBox();
  if (!from || !to) throw new Error("drag: 要素の位置が取得できません");

  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  // activationConstraint(8px) を超えるように段階的に移動
  const steps = 12;
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(
      from.x + from.width / 2 + ((to.x + to.width / 2 - from.x - from.width / 2) * i) / steps,
      from.y + from.height / 2 + ((to.y + 40 - from.y - from.height / 2) * i) / steps,
    );
  }
  await page.mouse.up();
}

test("E2E-13 カンバンD&D: 未着手 → 進行中 へドラッグするとステータスが変わり永続化される（F-07）", async ({
  page,
}) => {
  await page.goto("/board");
  await expect(
    page.locator('[data-status="TODO"]').getByText(T.tomorrow),
  ).toBeVisible();

  await dragTo(page, T.tomorrow, "IN_PROGRESS");

  // 楽観更新で即時移動 + トースト
  await expect(
    page.locator('[data-status="IN_PROGRESS"]').getByText(T.tomorrow),
  ).toBeVisible();
  await expect(page.getByText("ステータスを「進行中」に変更しました")).toBeVisible();

  // リロード後も保持（サーバー反映の確認）
  await page.reload();
  await expect(
    page.locator('[data-status="IN_PROGRESS"]').getByText(T.tomorrow),
  ).toBeVisible();
  await expect(page.locator('[data-status="TODO"]').getByText(T.tomorrow)).toBeHidden();
});

test("E2E-14 カンバン表示: 4列構成でフィクスチャが正しい列に配置される（F-07）", async ({
  page,
}) => {
  await page.goto("/board");
  for (const label of ["未着手", "進行中", "保留", "完了"]) {
    await expect(page.getByText(label, { exact: true }).first()).toBeVisible();
  }
  await expect(page.locator('[data-status="TODO"]').getByText(T.overdue)).toBeVisible();
  await expect(page.locator('[data-status="TODO"]').getByText(T.noDue)).toBeVisible();
  await expect(
    page.locator('[data-status="IN_PROGRESS"]').getByText(T.today),
  ).toBeVisible();
  await expect(
    page.locator('[data-status="ON_HOLD"]').getByText(T.nextWeek),
  ).toBeVisible();
  await expect(page.locator('[data-status="DONE"]').getByText(T.done)).toBeVisible();
  // アーカイブ済みはボードに出ない（F-13）
  await expect(page.getByText(T.archived)).toBeHidden();
});
