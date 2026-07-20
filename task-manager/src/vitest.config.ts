// Vitest 設定（単体テスト。技術仕様書 3.2 / 9.3）
// 対象: lib/ 配下の純粋ロジック（date / validation / constants）

import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname),
    },
  },
  test: {
    include: ["tests/unit/**/*.test.ts", "tests/unit/**/*.test.tsx"],
    environment: "node",
  },
});
