"use client";

// S-04 タスク作成・編集モーダル（ワイヤーフレーム S-04）
// タイトルだけ入れて Enter で登録完了（他項目はすべて既定値あり・任意）

import { useEffect, useMemo, useState, useTransition } from "react";
import { CalendarPlus, ChevronsUpDown, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { createTask, updateTask } from "@/lib/actions/tasks";
import { createTag } from "@/lib/actions/tags";
import {
  STATUS_COLORS,
  STATUS_LABELS,
  PRIORITY_LABELS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/constants";
import type { TagDto, TaskDetail, TaskInput } from "@/lib/types";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { TagChip } from "@/components/task/tag-chip";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

type FormState = {
  title: string;
  projectId: number | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string; // "" = 期限なし
  tagIds: number[];
  note: string;
};

function initialState(
  task?: TaskDetail | null,
  defaults?: { projectId?: number | null; dueDate?: string | null },
): FormState {
  if (task) {
    return {
      title: task.title,
      projectId: task.project?.id ?? null,
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate ?? "",
      tagIds: task.tags.map((t) => t.id),
      note: task.note ?? "",
    };
  }
  return {
    title: "",
    projectId: defaults?.projectId ?? null,
    status: "TODO",
    priority: "MEDIUM",
    dueDate: defaults?.dueDate ?? "",
    tagIds: [],
    note: "",
  };
}

export function TaskFormDialog({
  open,
  onOpenChange,
  projects,
  tags,
  task,
  defaultProjectId,
  defaultDueDate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projects: { id: number; name: string }[];
  tags: Pick<TagDto, "id" | "name" | "color">[];
  task?: TaskDetail | null; // 指定時は編集モード
  defaultProjectId?: number | null;
  defaultDueDate?: string | null;
}) {
  const isEdit = !!task;
  const defaults = useMemo(
    () => ({ projectId: defaultProjectId, dueDate: defaultDueDate }),
    [defaultProjectId, defaultDueDate],
  );
  const [form, setForm] = useState<FormState>(() => initialState(task, defaults));
  const [snapshot, setSnapshot] = useState(() => JSON.stringify(initialState(task, defaults)));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [localTags, setLocalTags] = useState(tags);
  const [tagQuery, setTagQuery] = useState("");
  const [tagPopoverOpen, setTagPopoverOpen] = useState(false);
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  // モーダルを開くたびに初期化（編集対象・既定値の変化にも追従）
  useEffect(() => {
    if (open) {
      const init = initialState(task, defaults);
      setForm(init);
      setSnapshot(JSON.stringify(init));
      setFieldErrors({});
      setTagQuery("");
    }
  }, [open, task, defaults]);

  useEffect(() => setLocalTags(tags), [tags]);

  const isDirty = JSON.stringify(form) !== snapshot;

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const requestClose = (next: boolean) => {
    if (!next && isDirty) {
      setDiscardConfirmOpen(true);
      return;
    }
    onOpenChange(next);
  };

  const selectedTags = localTags.filter((t) => form.tagIds.includes(t.id));
  const exactMatch = localTags.some(
    (t) => t.name.toLowerCase() === tagQuery.trim().toLowerCase(),
  );

  const handleCreateTag = (name: string) => {
    startTransition(async () => {
      const result = await createTag({ name });
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      setLocalTags((prev) => [...prev, { id: result.data.id, name, color: "#6B7280" }]);
      set("tagIds", [...form.tagIds, result.data.id]);
      setTagQuery("");
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const input: TaskInput = {
      title: form.title,
      projectId: form.projectId,
      status: form.status,
      priority: form.priority,
      dueDate: form.dueDate === "" ? null : form.dueDate,
      tagIds: form.tagIds,
      note: form.note === "" ? null : form.note,
    };
    startTransition(async () => {
      const result = isEdit ? await updateTask(task!.id, input) : await createTask(input);
      if (!result.ok) {
        if (result.fieldErrors && Object.keys(result.fieldErrors).length > 0) {
          setFieldErrors(result.fieldErrors);
        } else {
          toast.error(result.message);
        }
        return;
      }
      toast.success(
        isEdit ? "タスクを保存しました" : `タスク「${form.title.trim()}」を作成しました`,
      );
      onOpenChange(false);
    });
  };

  return (
    <>
      <Dialog open={open} onOpenChange={requestClose}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>{isEdit ? "タスクを編集" : "新しいタスク"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* タイトル（必須・自動フォーカス・Enterで保存） */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="task-title">
                タイトル <span className="text-red-500">*</span>
              </Label>
              <Input
                id="task-title"
                autoFocus
                placeholder="例: 見積書を再提出する"
                value={form.title}
                onChange={(e) => set("title", e.target.value)}
                aria-invalid={!!fieldErrors.title}
              />
              {fieldErrors.title && (
                <p className="text-xs text-red-600">{fieldErrors.title[0]}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* プロジェクト */}
              <div className="flex flex-col gap-1.5">
                <Label>プロジェクト</Label>
                <Select
                  value={form.projectId === null ? "none" : String(form.projectId)}
                  onValueChange={(v) => set("projectId", v === "none" ? null : Number(v))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">未所属</SelectItem>
                    {projects.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldErrors.projectId && (
                  <p className="text-xs text-red-600">{fieldErrors.projectId[0]}</p>
                )}
              </div>
              {/* ステータス */}
              <div className="flex flex-col gap-1.5">
                <Label>ステータス</Label>
                <Select
                  value={form.status}
                  onValueChange={(v) => set("status", v as TaskStatus)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TASK_STATUSES.map((status) => (
                      <SelectItem key={status} value={status}>
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className={cn("size-2 rounded-full", STATUS_COLORS[status].dot)}
                          />
                          {STATUS_LABELS[status]}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* 優先度（セグメント式・1クリック） */}
              <div className="flex flex-col gap-1.5">
                <Label>優先度</Label>
                <ToggleGroup
                  type="single"
                  variant="outline"
                  value={form.priority}
                  onValueChange={(v) => {
                    if (v) set("priority", v as TaskPriority);
                  }}
                  className="w-full"
                >
                  {TASK_PRIORITIES.map((p) => (
                    <ToggleGroupItem key={p} value={p} className="flex-1">
                      {PRIORITY_LABELS[p]}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </div>
              {/* 期限（ネイティブ日付ピッカー + クリア） */}
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="task-due">期限</Label>
                <div className="flex items-center gap-1">
                  <Input
                    id="task-due"
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => set("dueDate", e.target.value)}
                    aria-invalid={!!fieldErrors.dueDate}
                  />
                  {form.dueDate && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => set("dueDate", "")}
                      aria-label="期限をクリア"
                    >
                      <X className="size-4" />
                    </Button>
                  )}
                </div>
                {fieldErrors.dueDate && (
                  <p className="text-xs text-red-600">{fieldErrors.dueDate[0]}</p>
                )}
              </div>
            </div>

            {/* タグ（複数選択 + その場で新規作成） */}
            <div className="flex flex-col gap-1.5">
              <Label>タグ</Label>
              <div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-lg border border-input px-2 py-1.5">
                {selectedTags.map((tag) => (
                  <TagChip
                    key={tag.id}
                    tag={tag}
                    onRemove={() =>
                      set("tagIds", form.tagIds.filter((id) => id !== tag.id))
                    }
                  />
                ))}
                <Popover open={tagPopoverOpen} onOpenChange={setTagPopoverOpen}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs text-slate-500 hover:bg-slate-100"
                    >
                      タグを追加…
                      <ChevronsUpDown className="size-3" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent className="w-64 p-0" align="start">
                    <Command>
                      <CommandInput
                        placeholder="タグ名で検索…"
                        value={tagQuery}
                        onValueChange={setTagQuery}
                      />
                      <CommandList>
                        <CommandEmpty>
                          {tagQuery.trim() === "" ? "タグがありません" : null}
                        </CommandEmpty>
                        <CommandGroup>
                          {localTags.map((tag) => {
                            const selected = form.tagIds.includes(tag.id);
                            return (
                              <CommandItem
                                key={tag.id}
                                value={tag.name}
                                onSelect={() =>
                                  set(
                                    "tagIds",
                                    selected
                                      ? form.tagIds.filter((id) => id !== tag.id)
                                      : [...form.tagIds, tag.id],
                                  )
                                }
                              >
                                <TagChip tag={tag} />
                                {selected && <span className="ml-auto text-xs">✓</span>}
                              </CommandItem>
                            );
                          })}
                          {tagQuery.trim() !== "" && !exactMatch && (
                            <CommandItem
                              value={`__create__${tagQuery}`}
                              onSelect={() => handleCreateTag(tagQuery.trim())}
                            >
                              <Plus className="size-3.5" />
                              「{tagQuery.trim()}」を新規作成
                            </CommandItem>
                          )}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
              {fieldErrors.tagIds && (
                <p className="text-xs text-red-600">{fieldErrors.tagIds[0]}</p>
              )}
            </div>

            {/* メモ（この欄のみ Enter は改行） */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="task-note">メモ</Label>
              <Textarea
                id="task-note"
                rows={4}
                value={form.note}
                onChange={(e) => set("note", e.target.value)}
                aria-invalid={!!fieldErrors.note}
              />
              {fieldErrors.note && (
                <p className="text-xs text-red-600">{fieldErrors.note[0]}</p>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => requestClose(false)}>
                キャンセル
              </Button>
              <Button
                type="submit"
                disabled={pending}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <CalendarPlus className="size-4" />
                {isEdit ? "保存する" : "作成する"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 未保存変更の破棄確認（変更なしなら即閉じ。UIコンポーネント仕様 4.4） */}
      <ConfirmDialog
        open={discardConfirmOpen}
        onOpenChange={setDiscardConfirmOpen}
        title="変更を破棄しますか？"
        description="保存していない変更は失われます。"
        confirmLabel="破棄する"
        destructive
        onConfirm={() => {
          setDiscardConfirmOpen(false);
          onOpenChange(false);
        }}
      />
    </>
  );
}
