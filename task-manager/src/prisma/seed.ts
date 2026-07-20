// 開発・動作確認用シード（DB設計書 8.2）
// 既存データが 1 件でもあれば何もせず終了する（冪等性）

import { addDays, format, subDays } from "date-fns";
import { prisma } from "../lib/db";

function ymd(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

async function main() {
  const [projectCount, taskCount, tagCount] = await Promise.all([
    prisma.project.count(),
    prisma.task.count(),
    prisma.tag.count(),
  ]);
  if (projectCount + taskCount + tagCount > 0) {
    console.log("既存データが存在するためシードをスキップしました。");
    return;
  }

  const today = new Date();

  const productProject = await prisma.project.create({
    data: {
      name: "新製品企画",
      description: "2026年秋リリース予定の新製品に関する企画・準備タスク",
    },
  });
  const kaizenProject = await prisma.project.create({
    data: {
      name: "社内改善",
      description: "業務フロー・ツールまわりの改善タスク",
    },
  });

  const meetingTag = await prisma.tag.create({
    data: { name: "会議", color: "#3B82F6" },
  });
  const docsTag = await prisma.tag.create({
    data: { name: "資料作成", color: "#22C55E" },
  });
  const checkTag = await prisma.tag.create({
    data: { name: "要確認", color: "#EF4444" },
  });

  type SeedTask = {
    title: string;
    status?: "TODO" | "IN_PROGRESS" | "ON_HOLD" | "DONE";
    priority?: "HIGH" | "MEDIUM" | "LOW";
    dueDate?: string | null;
    note?: string | null;
    isArchived?: boolean;
    completedDaysAgo?: number; // DONE 用: 何日前に完了したか
    projectId?: number | null;
    tagIds?: number[];
  };

  const tasks: SeedTask[] = [
    // --- 期限切れ（overdue） ---
    {
      title: "市場調査レポートの下書き",
      status: "IN_PROGRESS",
      priority: "HIGH",
      dueDate: ymd(subDays(today, 5)),
      note: "競合3社の価格帯・チャネルを比較する。図表は資料作成タグの共有テンプレを使用。",
      projectId: productProject.id,
      tagIds: [docsTag.id, checkTag.id],
    },
    {
      title: "経費精算ルールの確認",
      status: "TODO",
      priority: "MEDIUM",
      dueDate: ymd(subDays(today, 2)),
      projectId: kaizenProject.id,
      tagIds: [checkTag.id],
    },
    {
      title: "ベンダーへの見積依頼メール",
      status: "ON_HOLD",
      priority: "HIGH",
      dueDate: ymd(subDays(today, 1)),
      note: "先方の担当者交代待ち。連絡が来たら再開する。",
      projectId: productProject.id,
    },
    // --- 本日期限（today） ---
    {
      title: "企画会議のアジェンダ作成",
      status: "IN_PROGRESS",
      priority: "HIGH",
      dueDate: ymd(today),
      projectId: productProject.id,
      tagIds: [meetingTag.id, docsTag.id],
    },
    {
      title: "週次定例の議事録共有",
      status: "TODO",
      priority: "LOW",
      dueDate: ymd(today),
      projectId: kaizenProject.id,
      tagIds: [meetingTag.id],
    },
    // --- 今週〜将来期限 ---
    {
      title: "プロトタイプ仕様の叩き台作成",
      status: "TODO",
      priority: "HIGH",
      dueDate: ymd(addDays(today, 2)),
      note: "まずは画面イメージ3案。来週のレビュー会議に間に合わせる。",
      projectId: productProject.id,
      tagIds: [docsTag.id],
    },
    {
      title: "社内Wikiの構成見直し案",
      status: "TODO",
      priority: "MEDIUM",
      dueDate: ymd(addDays(today, 4)),
      projectId: kaizenProject.id,
    },
    {
      title: "ユーザーインタビューの日程調整",
      status: "IN_PROGRESS",
      priority: "MEDIUM",
      dueDate: ymd(addDays(today, 7)),
      projectId: productProject.id,
      tagIds: [meetingTag.id],
    },
    {
      title: "予算計画のドラフト提出",
      status: "TODO",
      priority: "HIGH",
      dueDate: ymd(addDays(today, 14)),
      projectId: productProject.id,
      tagIds: [docsTag.id, checkTag.id],
    },
    {
      title: "会議室予約システムの乗り換え検討",
      status: "ON_HOLD",
      priority: "LOW",
      dueDate: ymd(addDays(today, 21)),
      note: "現行契約の更新月（来月）まで保留。",
      projectId: kaizenProject.id,
    },
    // --- 期限なし ---
    {
      title: "アイデアメモの整理",
      status: "TODO",
      priority: "LOW",
      dueDate: null,
      note: "思いついた改善ネタを随時ここに集約する。",
      projectId: null,
    },
    {
      title: "読んでおきたい業界レポート",
      status: "TODO",
      priority: "LOW",
      dueDate: null,
      projectId: null,
      tagIds: [checkTag.id],
    },
    // --- 完了（未アーカイブ） ---
    {
      title: "キックオフ会議の開催",
      status: "DONE",
      priority: "HIGH",
      dueDate: ymd(subDays(today, 7)),
      completedDaysAgo: 7,
      projectId: productProject.id,
      tagIds: [meetingTag.id],
    },
    {
      title: "旧ファイルサーバーの棚卸し",
      status: "DONE",
      priority: "MEDIUM",
      dueDate: ymd(subDays(today, 3)),
      completedDaysAgo: 2,
      projectId: kaizenProject.id,
    },
    // --- 完了 + アーカイブ済み ---
    {
      title: "昨年度の振り返り資料作成",
      status: "DONE",
      priority: "MEDIUM",
      dueDate: ymd(subDays(today, 14)),
      completedDaysAgo: 10,
      isArchived: true,
      projectId: kaizenProject.id,
      tagIds: [docsTag.id],
    },
  ];

  for (const t of tasks) {
    await prisma.task.create({
      data: {
        title: t.title,
        status: t.status ?? "TODO",
        priority: t.priority ?? "MEDIUM",
        dueDate: t.dueDate ?? null,
        note: t.note ?? null,
        isArchived: t.isArchived ?? false,
        completedAt:
          t.status === "DONE" ? subDays(today, t.completedDaysAgo ?? 0) : null,
        projectId: t.projectId ?? null,
        tags:
          t.tagIds && t.tagIds.length > 0
            ? { create: t.tagIds.map((tagId) => ({ tagId })) }
            : undefined,
      },
    });
  }

  console.log(
    `シード投入完了: プロジェクト2件 / タグ3件 / タスク${tasks.length}件（期限切れ・本日・今週・将来・期限なし・アーカイブ済みを含む）`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
