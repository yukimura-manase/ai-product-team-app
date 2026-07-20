// E2E 実行後: 退避しておいた元 DB（シードデータ）を復元する

import { restoreDb } from "./helpers/db";

export default function globalTeardown(): void {
  restoreDb();
}
