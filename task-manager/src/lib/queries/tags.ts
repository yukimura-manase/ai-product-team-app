// タグ取得クエリ（API設計書 Q-06）

import { prisma } from "@/lib/db";
import type { TagDto } from "@/lib/types";

// Q-06 タグ一覧取得（name 昇順、付与タスク件数付き）
export async function getTags(): Promise<TagDto[]> {
  const rows = await prisma.tag.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { tasks: true } } },
  });
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    color: row.color,
    taskCount: row._count.tasks,
  }));
}
