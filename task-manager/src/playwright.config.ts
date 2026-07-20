// Playwright E2E 設定（技術仕様書 3.2 / 9.3。Chromium のみ = NF-05）
// 本番ビルド（next start）に対して実行する。DB はテストごとに既知状態へリセットし、
// 実行前後で data/app.db の元データをバックアップ / 復元する（global-setup / teardown）。

import { defineConfig, devices } from "playwright/test";

const PORT = 3211;

export default defineConfig({
  testDir: "./tests/e2e",
  // 全テストが同一 SQLite ファイルを共有するため直列実行
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  globalSetup: "./tests/e2e/global-setup",
  globalTeardown: "./tests/e2e/global-teardown",
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: "ja-JP",
    timezoneId: "Asia/Tokyo",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
