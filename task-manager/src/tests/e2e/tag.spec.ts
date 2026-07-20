// E2E-22〜25: タグCRUD（F-10）
// サイドバーの歯車 → S-07 タグ管理モーダルで 作成 / 名称変更 / 削除 / 重複エラー

import { expect, test, type Page } from "playwright/test";
import { T, TAGS, resetDb } from "./helpers/db";

async function openTagManager(page: Page) {
  await page.getByRole("button", { name: "タグを管理" }).click();
  const dialog = page.getByRole("dialog").filter({ hasText: "タグ管理" });
  await expect(dialog).toBeVisible();
  return dialog;
}

test.beforeEach(async ({ page }) => {
  resetDb();
  await page.goto("/");
});

test("E2E-22 タグ作成: 名前と色を指定して追加され、一覧に使用0件で表示される", async ({
  page,
}) => {
  const dialog = await openTagManager(page);
  await dialog.getByPlaceholder("新しいタグ名…").fill("緊急");
  await dialog.getByRole("button", { name: "色: orange" }).click();
  await dialog.getByRole("button", { name: "追加" }).click();

  await expect(page.getByText("タグ「緊急」を作成しました")).toBeVisible();
  await expect(dialog.getByText("緊急")).toBeVisible();
});

test("E2E-23 タグ名称変更: 変更がタスク一覧のチップにも反映される", async ({ page }) => {
  // 変更前: 本日期限タスクB に「会議」チップ
  await expect(
    page.locator("tbody tr", { hasText: T.today }).getByText(TAGS.meeting),
  ).toBeVisible();

  const dialog = await openTagManager(page);
  const row = dialog.locator("div.group", { hasText: TAGS.meeting });
  await row.hover();
  await row.getByRole("button", { name: `タグ「${TAGS.meeting}」を編集` }).click();
  await dialog.locator("input:focus").fill("打合せ"); // 編集フォームは autoFocus
  await dialog.getByRole("button", { name: "保存" }).click();
  await expect(page.getByText("タグを保存しました")).toBeVisible();

  await page.keyboard.press("Escape"); // モーダルを閉じる
  await expect(
    page.locator("tbody tr", { hasText: T.today }).getByText("打合せ"),
  ).toBeVisible();
});

test("E2E-24 タグ削除: タスクからタグが外れるがタスク本体は残る", async ({ page }) => {
  const dialog = await openTagManager(page);
  const row = dialog.locator("div.group", { hasText: TAGS.check });
  await row.hover();
  await row.getByRole("button", { name: `タグ「${TAGS.check}」を削除` }).click();

  const confirm = page.getByRole("alertdialog");
  await expect(confirm.getByText(`タグ「${TAGS.check}」を削除しますか？`)).toBeVisible();
  await expect(confirm.getByText(/1 件のタスクからこのタグが外れます/)).toBeVisible();
  await confirm.getByRole("button", { name: "削除する" }).click();
  await expect(page.getByText(`タグ「${TAGS.check}」を削除しました`)).toBeVisible();

  await page.keyboard.press("Escape");
  const taskRow = page.locator("tbody tr", { hasText: T.overdue });
  await expect(taskRow).toBeVisible(); // タスク本体は残る
  await expect(taskRow.getByText(TAGS.check)).toBeHidden(); // チップは消える
});

test("E2E-25 タグ重複エラー: 同名タグの作成はエラーメッセージを表示する", async ({ page }) => {
  const dialog = await openTagManager(page);
  await dialog.getByPlaceholder("新しいタグ名…").fill(TAGS.docs);
  await dialog.getByRole("button", { name: "追加" }).click();
  await expect(dialog.getByText("同じ名前のタグが既に存在します")).toBeVisible();
});
