// E2E 実行前: 既存 DB（シードデータ）を退避してからフィクスチャを投入する
// ※既存の data/app.db は global-teardown でバイト単位そのまま復元される

import { backupDb, resetDb } from "./helpers/db";

export default function globalSetup(): void {
  backupDb();
  resetDb();
}
