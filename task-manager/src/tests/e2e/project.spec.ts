// E2E-18〜21: プロジェクト管理（F-01）
// 作成・編集・削除（配下タスクの扱い2択: detach / cascade）

import { expect, test } from "playwright/test";
import { P, T, resetDb } from "./helpers/db";

test.beforeEach(async ({ page }) => {
  resetDb();
  await page.goto("/projects");
});

test("E2E-18 プロジェクト作成: 名称・説明を入力して一覧に反映される", async ({ page }) => {
  await page.getByRole("button", { name: "新規プロジェクト" }).click();
  await page.getByPlaceholder("プロジェクト名（必須）").fill("E2E新規プロジェクト");
  await page.getByPlaceholder("説明（任意）").fill("テストで作成");
  await page.getByRole("button", { name: "追加" }).click();

  await expect(page.getByText("プロジェクト「E2E新規プロジェクト」を作成しました")).toBeVisible();
  const row = page.locator("tbody tr", { hasText: "E2E新規プロジェクト" });
  await expect(row).toBeVisible();
  await expect(row.getByText("0 件")).toBeVisible();
});

test("E2E-18b プロジェクト作成の検証: 名称空はエラー", async ({ page }) => {
  await page.getByRole("button", { name: "新規プロジェクト" }).click();
  await page.getByRole("button", { name: "追加" }).click();
  await expect(page.getByText("プロジェクト名を入力してください")).toBeVisible();
});

test("E2E-19 プロジェクト編集: 名称・説明を変更できる", async ({ page }) => {
  const row = page.locator("tbody tr", { hasText: P.kaizen });
  await row.hover();
  await row.getByRole("button", { name: "編集" }).click();

  await page.getByPlaceholder("プロジェクト名（必須）").fill("社内改善2026");
  await page.getByRole("button", { name: "保存" }).click();

  await expect(page.getByText("プロジェクトを保存しました")).toBeVisible();
  await expect(page.locator("tbody tr", { hasText: "社内改善2026" })).toBeVisible();
});

test("E2E-20 プロジェクト削除（detach）: タスクは未所属で残る", async ({ page }) => {
  const row = page.locator("tbody tr", { hasText: P.kaizen });
  await row.hover();
  await row.getByRole("button", { name: "削除" }).click();

  const dialog = page.getByRole("alertdialog");
  await expect(
    dialog.getByText(`プロジェクト「${P.kaizen}」を削除しますか？`),
  ).toBeVisible();
  await expect(dialog.getByText(/配下に 3 件のタスクがあります/)).toBeVisible();
  await dialog.getByRole("button", { name: "タスクは未所属として残す" }).click();

  await expect(
    page.getByText(`プロジェクト「${P.kaizen}」を削除しました（タスクは未所属化）`),
  ).toBeVisible();
  await expect(page.locator("tbody tr", { hasText: P.kaizen })).toBeHidden();

  // 配下タスクは未所属で残っている
  await page.goto("/");
  const taskRow = page.locator("tbody tr", { hasText: T.tomorrow });
  await expect(taskRow).toBeVisible();
  await expect(taskRow.getByText("未所属")).toBeVisible();
});

test("E2E-21 プロジェクト削除（cascade）: 配下タスクもまとめて削除される", async ({ page }) => {
  const row = page.locator("tbody tr", { hasText: P.product });
  await row.hover();
  await row.getByRole("button", { name: "削除" }).click();

  const dialog = page.getByRole("alertdialog");
  await dialog
    .getByRole("button", { name: /配下のタスク \d+ 件もまとめて削除する/ })
    .click();

  await expect(
    page.getByText(`プロジェクト「${P.product}」と配下のタスクを削除しました`),
  ).toBeVisible();

  await page.goto("/");
  await expect(page.locator("tbody tr", { hasText: T.overdue })).toBeHidden();
  await expect(page.locator("tbody tr", { hasText: T.today })).toBeHidden();
  await expect(page.locator("tbody tr", { hasText: T.tomorrow })).toBeVisible(); // 別PJは残る
});

test("E2E-21b 削除ダイアログの件数表示とカスケード削除対象の整合性（アーカイブ済み含む・BUG-01修正後）", async ({
  page,
}) => {
  // P.product の未アーカイブは2件 + アーカイブ済みタスクGの計3件が削除対象
  const row = page.locator("tbody tr", { hasText: P.product });
  await row.hover();
  await row.getByRole("button", { name: "削除" }).click();
  const dialog = page.getByRole("alertdialog");
  // ダイアログはアーカイブ済みを含む総数と内訳を表示する（表示件数 = 実際の削除範囲）
  await expect(
    dialog.getByText(/配下に 3 件のタスクがあります（うちアーカイブ済み 1 件）/),
  ).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "配下のタスク 3 件もまとめて削除する" }),
  ).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "タスクは未所属として残す（3 件）" }),
  ).toBeVisible();
  await dialog.getByRole("button", { name: /まとめて削除する/ }).click();
  await expect(page.getByText(/配下のタスクを削除しました/)).toBeVisible();

  // アーカイブ済みタスクGも削除されている（表示した3件と削除範囲が一致）
  await page.goto("/archive");
  await expect(page.getByText(T.archived)).toBeHidden();
});

test("E2E-21c 削除ダイアログ（detach）: アーカイブ済みタスクも未所属化される", async ({
  page,
}) => {
  const row = page.locator("tbody tr", { hasText: P.product });
  await row.hover();
  await row.getByRole("button", { name: "削除" }).click();
  const dialog = page.getByRole("alertdialog");
  await dialog.getByRole("button", { name: "タスクは未所属として残す（3 件）" }).click();
  await expect(page.getByText(/（タスクは未所属化）/)).toBeVisible();

  // アーカイブ済みタスクGは削除されず未所属で残る
  await page.goto("/archive");
  await expect(page.getByText(T.archived)).toBeVisible();
  const archivedRow = page.locator("tbody tr", { hasText: T.archived });
  await expect(archivedRow.getByText("未所属")).toBeVisible();
});
