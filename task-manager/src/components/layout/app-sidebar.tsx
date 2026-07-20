// サイドバー（画面遷移図 3.1: ビュー切替・プロジェクト一覧・タグ・アーカイブ）

import Link from "next/link";
import { Archive } from "lucide-react";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { SidebarProjects } from "@/components/layout/sidebar-projects";
import { SidebarTagSettings } from "@/components/layout/sidebar-tag-settings";
import { SidebarTags } from "@/components/layout/sidebar-tags";
import type { ProjectWithCount, TagDto } from "@/lib/types";

export function AppSidebar({
  projects,
  tags,
}: {
  projects: ProjectWithCount[];
  tags: TagDto[];
}) {
  return (
    <aside className="flex w-60 shrink-0 flex-col gap-6 border-r border-slate-200 bg-white p-4">
      {/* アプリ名 */}
      <Link href="/" className="px-2 text-lg font-semibold text-slate-800">
        タスク管理
      </Link>

      {/* ビュー切替 */}
      <div>
        <p className="mb-1 px-3 text-xs font-medium text-slate-500">ビュー</p>
        <SidebarNav />
      </div>

      {/* プロジェクト一覧（クリックで絞り込み） */}
      <div>
        <div className="mb-1 flex items-center justify-between px-3">
          <p className="text-xs font-medium text-slate-500">プロジェクト</p>
          <Link href="/projects" className="text-xs text-blue-600 hover:underline">
            管理
          </Link>
        </div>
        <SidebarProjects projects={projects} />
      </div>

      {/* タグ（クリックで絞り込みトグル） */}
      <div>
        <div className="mb-2 flex items-center justify-between px-3">
          <p className="text-xs font-medium text-slate-500">タグ</p>
          <SidebarTagSettings tags={tags} />
        </div>
        <SidebarTags tags={tags} />
      </div>

      {/* その他 */}
      <div className="mt-auto">
        <p className="mb-1 px-3 text-xs font-medium text-slate-500">その他</p>
        <Link
          href="/archive"
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
        >
          <Archive className="size-4" />
          アーカイブ
        </Link>
      </div>
    </aside>
  );
}
