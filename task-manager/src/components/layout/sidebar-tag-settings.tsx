"use client";

// サイドバーのタグ歯車 → S-07 タグ管理モーダル起動（画面遷移図 3.1）

import { useState } from "react";
import { Settings2 } from "lucide-react";
import type { TagDto } from "@/lib/types";
import { TagManagerDialog } from "@/components/tag/tag-manager-dialog";

export function SidebarTagSettings({ tags }: { tags: TagDto[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-slate-400 hover:text-slate-600"
        aria-label="タグを管理"
      >
        <Settings2 className="size-3.5" />
      </button>
      <TagManagerDialog open={open} onOpenChange={setOpen} tags={tags} />
    </>
  );
}
