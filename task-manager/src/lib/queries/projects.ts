// プロジェクト取得クエリ（API設計書 Q-05 v1.2）

import { prisma } from "@/lib/db";
import type { ProjectWithCount } from "@/lib/types";

// Q-05 プロジェクト一覧取得（未アーカイブ / アーカイブ済みタスク件数付き、createdAt 昇順)
// archivedTaskCount は削除ダイアログの影響範囲表示に使用（BUG-01: cascade はアーカイブ済みも削除するため）
export async function getProjects(): Promise<ProjectWithCount[]> {
  const [rows, archivedCounts] = await Promise.all([
    prisma.project.findMany({
      orderBy: { createdAt: "asc" },
      include: {
        _count: { select: { tasks: { where: { isArchived: false } } } },
      },
    }),
    prisma.task.groupBy({
      by: ["projectId"],
      where: { isArchived: true, projectId: { not: null } },
      _count: { _all: true },
    }),
  ]);
  const archivedMap = new Map(
    archivedCounts.map((c) => [c.projectId, c._count._all]),
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    taskCount: row._count.tasks,
    archivedTaskCount: archivedMap.get(row.id) ?? 0,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }));
}
