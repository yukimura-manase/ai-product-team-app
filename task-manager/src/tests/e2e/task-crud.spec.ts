// E2E-01〜05: タスクCRUD（F-02, F-11）
// 作成（タイトルのみ Enter）→ 一覧反映 / 入力検証 / 詳細パネル編集 / メモ編集 / 削除確認

import { expect, test } from "playwright/test";
import { T, resetDb } from "./helpers/db";

test.beforeEach(async ({ page }) => {
  resetDb();
  await page.goto("/");
});

test("E2E-01 タスク作成: タイトルのみ入力して Enter で登録され一覧に反映される", async ({
  page,
}) => {
  await page.getByRole("banner").getByRole("button", { name: "新規タスク" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("新しいタスク")).toBeVisible();

  await page.locator("#task-title").fill("E2Eで作成したタスク");
  await page.locator("#task-title").press("Enter");

  await expect(page.getByText("タスク「E2Eで作成したタスク」を作成しました")).toBeVisible();
  await expect(dialog).toBeHidden();
  await expect(
    page.locator("tbody tr", { hasText: "E2Eで作成したタスク" }),
  ).toBeVisible();
  // 既定値: ステータス未着手・優先度は行内で確認できる（新規は既定 TODO / MEDIUM）
  const row = page.locator("tbody tr", { hasText: "E2Eで作成したタスク" });
  await expect(row.getByLabel("ステータスを変更")).toContainText("未着手");
});

test("E2E-02 タスク作成の入力検証: タイトル空のまま送信するとエラー表示", async ({ page }) => {
  await page.getByRole("banner").getByRole("button", { name: "新規タスク" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "作成する" }).click();
  await expect(dialog.getByText("タイトルを入力してください")).toBeVisible();
  await expect(dialog).toBeVisible(); // ダイアログは閉じない
});

test("E2E-03 詳細パネル: 行クリックで開き、編集ダイアログからタイトル・優先度を変更できる", async ({
  page,
}) => {
  await page.locator("tbody tr", { hasText: T.tomorrow }).locator("td").first().click();
  await expect(page).toHaveURL(/task=3/);
  const panel = page.getByRole("dialog"); // Sheet
  await expect(panel.getByText(T.tomorrow)).toBeVisible();

  await panel.getByRole("button", { name: "編集" }).click();
  const editDialog = page.getByRole("dialog").filter({ hasText: "タスクを編集" });
  await editDialog.locator("#task-title").fill("明日期限タスクC改");
  await editDialog.getByRole("radio", { name: "高" }).click();
  await editDialog.getByRole("button", { name: "保存する" }).click();

  await expect(page.getByText("タスクを保存しました")).toBeVisible();
  await expect(page.locator("tbody tr", { hasText: "明日期限タスクC改" })).toBeVisible();
});

test("E2E-04 メモ編集: 詳細パネルでメモを入力しフォーカスアウトで保存される（F-11）", async ({
  page,
}) => {
  await page.locator("tbody tr", { hasText: T.tomorrow }).locator("td").first().click();
  const panel = page.getByRole("dialog");
  await panel.getByRole("button", { name: "クリックしてメモを追加" }).click();
  await panel.locator("textarea").fill("E2Eで書いたメモ\n2行目");
  await panel.locator("textarea").blur();
  await expect(page.getByText("メモを保存しました")).toBeVisible();

  // リロードしても保持される（永続化）
  await page.reload();
  await expect(page.getByRole("dialog").getByText("E2Eで書いたメモ")).toBeVisible();
});

test("E2E-05 タスク削除: 確認ダイアログを経て一覧から消える", async ({ page }) => {
  const row = page.locator("tbody tr", { hasText: T.noDue });
  await row.hover();
  await row.getByRole("button", { name: "削除" }).click();

  const confirm = page.getByRole("alertdialog");
  await expect(
    confirm.getByText(`タスク「${T.noDue}」を削除しますか？`),
  ).toBeVisible();
  await confirm.getByRole("button", { name: "削除する" }).click();

  await expect(page.getByText("タスクを削除しました")).toBeVisible();
  await expect(page.locator("tbody tr", { hasText: T.noDue })).toBeHidden();
});
