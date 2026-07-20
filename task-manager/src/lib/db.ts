// Prisma Client シングルトン（better-sqlite3 ドライバアダプタ使用。技術仕様書 3.2）
// DB 実体: task-manager/data/app.db（アプリルート src/ の 1 つ上の data/）

import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { PrismaBetterSQLite3 } from "@prisma/adapter-better-sqlite3";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient(): PrismaClient {
  const dbPath = path.resolve(process.cwd(), "..", "data", "app.db");
  const adapter = new PrismaBetterSQLite3({ url: `file:${dbPath}` });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
