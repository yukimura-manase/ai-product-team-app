"use client";

// ビュー切替ナビ（画面遷移図 3.1）
// ビューを切り替えてもプロジェクト・タグの絞り込みクエリを引き継ぐ

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Calendar, List, SquareKanban } from "lucide-react";
import { cn } from "@/lib/utils";

const VIEW_ITEMS = [
  { href: "/", label: "リスト", icon: List },
  { href: "/board", label: "ボード", icon: SquareKanban },
  { href: "/calendar", label: "カレンダー", icon: Calendar },
] as const;

export function SidebarNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // 絞り込み状態（project / tag）のみ引き継ぐ（task 等の画面固有クエリは引き継がない）
  const carried = new URLSearchParams();
  const project = searchParams.get("project");
  const tag = searchParams.get("tag");
  if (project) carried.set("project", project);
  if (tag) carried.set("tag", tag);
  const suffix = carried.toString() ? `?${carried.toString()}` : "";

  return (
    <nav className="flex flex-col gap-0.5">
      {VIEW_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={`${href}${suffix}`}
            className={cn(
              "flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100",
              active && "bg-slate-200 font-medium",
            )}
          >
            <Icon className="size-4" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
