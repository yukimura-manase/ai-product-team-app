"use client";

// サイドバーのタグ絞り込み（画面遷移図 3.1: クリックでトグル、適用中はリング表示）

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { TagDto } from "@/lib/types";
import { TagChip } from "@/components/task/tag-chip";
import { buildQuery } from "@/lib/query-string";

const VIEW_PATHS = ["/", "/board", "/calendar"];

export function SidebarTags({ tags }: { tags: TagDto[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const viewPath = VIEW_PATHS.includes(pathname) ? pathname : "/";

  const selected = (searchParams.get("tag") ?? "")
    .split(",")
    .map((v) => Number(v.trim()))
    .filter((n) => Number.isInteger(n) && n > 0);

  const toggle = (tagId: number) => {
    const next = selected.includes(tagId)
      ? selected.filter((id) => id !== tagId)
      : [...selected, tagId];
    router.push(
      `${viewPath}${buildQuery(searchParams, {
        tag: next.length > 0 ? next.join(",") : null,
        task: null,
        edit: null,
      })}`,
    );
  };

  if (tags.length === 0) {
    return <p className="px-3 text-xs text-slate-400">タグがありません</p>;
  }

  return (
    <div className="flex flex-wrap gap-1.5 px-3">
      {tags.map((tag) => (
        <TagChip
          key={tag.id}
          tag={tag}
          selected={selected.includes(tag.id)}
          onClick={() => toggle(tag.id)}
        />
      ))}
    </div>
  );
}
