"use client";

// ヘッダー（画面遷移図 3.2: 画面タイトル + 絞り込み中プロジェクト名 + 新規タスクボタン常設）

import { usePathname, useSearchParams } from "next/navigation";
import type { TagDto } from "@/lib/types";
import { NewTaskButton } from "@/components/task/new-task-button";

const TITLES: Record<string, string> = {
  "/": "リスト",
  "/board": "ボード",
  "/calendar": "カレンダー",
  "/projects": "プロジェクト管理",
  "/archive": "アーカイブ",
};

const FILTERABLE_PATHS = ["/", "/board", "/calendar"];

export function AppHeader({
  projects,
  tags,
}: {
  projects: { id: number; name: string }[];
  tags: Pick<TagDto, "id" | "name" | "color">[];
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const title = TITLES[pathname] ?? "タスク管理";

  // 絞り込み中プロジェクト名の併記（例: リスト — 案件A）
  let suffix = "";
  if (FILTERABLE_PATHS.includes(pathname)) {
    const projectParam = searchParams.get("project");
    if (projectParam === "none") {
      suffix = " — 未所属";
    } else if (projectParam && /^\d+$/.test(projectParam)) {
      const project = projects.find((p) => p.id === Number(projectParam));
      if (project) suffix = ` — ${project.name}`;
    } else {
      suffix = " — すべて";
    }
  }

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6">
      <h1 className="text-xl font-semibold text-slate-800">
        {title}
        <span className="text-slate-400">{suffix}</span>
      </h1>
      <NewTaskButton projects={projects} tags={tags} enableShortcut />
    </header>
  );
}
