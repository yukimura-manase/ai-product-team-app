"use client";

// サイドバーのプロジェクト絞り込み（画面遷移図 3.1）
// クリックで現在ビューのままプロジェクト絞り込み。選択中はアクティブ背景

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { ProjectWithCount } from "@/lib/types";
import { buildQuery } from "@/lib/query-string";
import { cn } from "@/lib/utils";

const VIEW_PATHS = ["/", "/board", "/calendar"];

export function SidebarProjects({ projects }: { projects: ProjectWithCount[] }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const viewPath = VIEW_PATHS.includes(pathname) ? pathname : "/";
  const current = searchParams.get("project");
  const totalTaskCount = projects.reduce((sum, p) => sum + p.taskCount, 0);

  const hrefFor = (projectId: number | null) =>
    `${viewPath}${buildQuery(searchParams, {
      project: projectId === null ? null : String(projectId),
      task: null,
      edit: null,
    })}`;

  const itemClass = (active: boolean) =>
    cn(
      "flex items-center justify-between rounded-lg px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100",
      active && "bg-slate-200 font-medium",
    );

  return (
    <div className="flex flex-col gap-0.5">
      <Link href={hrefFor(null)} className={itemClass(current === null)}>
        <span>すべて</span>
        <span className="text-xs tabular-nums text-slate-500">{totalTaskCount}</span>
      </Link>
      {projects.map((project) => (
        <Link
          key={project.id}
          href={hrefFor(project.id)}
          className={itemClass(current === String(project.id))}
        >
          <span className="truncate">{project.name}</span>
          <span className="text-xs tabular-nums text-slate-500">{project.taskCount}</span>
        </Link>
      ))}
    </div>
  );
}
