"use client";

// S-07 タグ管理モーダル（ワイヤーフレーム S-07）… F-10
// 一覧・作成（プリセット8色）・名称/色のインライン編集・削除（使用件数明示）

import { useState, useTransition } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createTag, deleteTag, updateTag } from "@/lib/actions/tags";
import { DEFAULT_TAG_COLOR, TAG_COLOR_PRESETS } from "@/lib/constants";
import type { TagDto } from "@/lib/types";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { TagChip } from "@/components/task/tag-chip";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

function ColorPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (hex: string) => void;
}) {
  return (
    <div className="flex items-center gap-1">
      {Object.entries(TAG_COLOR_PRESETS).map(([name, preset]) => (
        <button
          key={name}
          type="button"
          onClick={() => onChange(preset.hex)}
          className={cn(
            "size-5 rounded-full border border-black/10",
            value.toLowerCase() === preset.hex.toLowerCase() &&
              "ring-2 ring-blue-500 ring-offset-1",
          )}
          style={{ backgroundColor: preset.hex }}
          aria-label={`色: ${name}`}
        />
      ))}
    </div>
  );
}

export function TagManagerDialog({
  open,
  onOpenChange,
  tags,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tags: TagDto[];
}) {
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState(DEFAULT_TAG_COLOR);
  const [addError, setAddError] = useState<string | undefined>();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState(DEFAULT_TAG_COLOR);
  const [editError, setEditError] = useState<string | undefined>();
  const [deleteTarget, setDeleteTarget] = useState<TagDto | null>(null);
  const [pending, startTransition] = useTransition();

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const result = await createTag({ name: newName, color: newColor });
      if (!result.ok) {
        setAddError(result.fieldErrors?.name?.[0] ?? result.message);
        return;
      }
      setAddError(undefined);
      setNewName("");
      setNewColor(DEFAULT_TAG_COLOR);
      toast.success(`タグ「${newName.trim()}」を作成しました`);
    });
  };

  const startEdit = (tag: TagDto) => {
    setEditingId(tag.id);
    setEditName(tag.name);
    setEditColor(tag.color);
    setEditError(undefined);
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId === null) return;
    startTransition(async () => {
      const result = await updateTag(editingId, { name: editName, color: editColor });
      if (!result.ok) {
        setEditError(result.fieldErrors?.name?.[0] ?? result.message);
        return;
      }
      setEditingId(null);
      toast.success("タグを保存しました");
    });
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    startTransition(async () => {
      const result = await deleteTag(target.id);
      setDeleteTarget(null);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success(`タグ「${target.name}」を削除しました`);
    });
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>タグ管理</DialogTitle>
          </DialogHeader>

          {/* 新規作成 */}
          <form onSubmit={handleCreate} className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <Input
                placeholder="新しいタグ名…"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                aria-invalid={!!addError}
              />
              <Button
                type="submit"
                size="sm"
                disabled={pending || newName.trim() === ""}
                className="shrink-0 bg-blue-600 hover:bg-blue-700"
              >
                <Plus className="size-3.5" />
                追加
              </Button>
            </div>
            <ColorPicker value={newColor} onChange={setNewColor} />
            {addError && <p className="text-xs text-red-600">{addError}</p>}
          </form>

          <div className="flex flex-col divide-y divide-slate-100 border-t border-slate-100">
            {tags.length === 0 && (
              <p className="py-6 text-center text-sm text-slate-500">
                タグがありません。上の欄から作成してください。
              </p>
            )}
            {tags.map((tag) =>
              editingId === tag.id ? (
                <form key={tag.id} onSubmit={handleUpdate} className="flex flex-col gap-2 py-3">
                  <div className="flex items-center gap-2">
                    <Input
                      autoFocus
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      aria-invalid={!!editError}
                    />
                    <Button type="submit" size="sm" disabled={pending} className="shrink-0">
                      保存
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="shrink-0"
                      onClick={() => setEditingId(null)}
                    >
                      キャンセル
                    </Button>
                  </div>
                  <ColorPicker value={editColor} onChange={setEditColor} />
                  {editError && <p className="text-xs text-red-600">{editError}</p>}
                </form>
              ) : (
                <div key={tag.id} className="group flex items-center gap-3 py-2.5">
                  <TagChip tag={tag} />
                  <span className="text-xs text-slate-500">
                    使用 {tag.taskCount ?? 0} 件
                  </span>
                  <span className="ml-auto flex gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`タグ「${tag.name}」を編集`}
                      onClick={() => startEdit(tag)}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`タグ「${tag.name}」を削除`}
                      className="text-red-600 hover:bg-red-50 hover:text-red-700"
                      onClick={() => setDeleteTarget(tag)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </span>
                </div>
              ),
            )}
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`タグ「${deleteTarget?.name ?? ""}」を削除しますか？`}
        description={`${deleteTarget?.taskCount ?? 0} 件のタスクからこのタグが外れます。タスク本体は削除されません。`}
        confirmLabel="削除する"
        destructive
        onConfirm={handleDelete}
      />
    </>
  );
}
