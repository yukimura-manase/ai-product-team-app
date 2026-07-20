"use client";

// 絞り込み + 適用中チップ + 並び替え（ワイヤーフレーム S-01 / F-08）
// 状態はすべて URL クエリで表現（システム設計書 5.1）。プロジェクト絞り込みはサイドバー担当

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, X } from "lucide-react";
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/constants";
import type { TagDto } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { buildQuery } from "@/lib/query-string";
import { cn } from "@/lib/utils";

const DUE_OPTIONS = [
  { value: "all", label: "すべて" },
  { value: "overdue", label: "期限切れ" },
  { value: "today", label: "今日" },
  { value: "week", label: "今週" },
  { value: "none", label: "期限なし" },
] as const;

const SORT_OPTIONS = [
  { value: "dueDate:asc", label: "期限が近い順" },
  { value: "dueDate:desc", label: "期限が遠い順" },
  { value: "priority:asc", label: "優先度が高い順" },
  { value: "priority:desc", label: "優先度が低い順" },
  { value: "createdAt:desc", label: "作成が新しい順" },
  { value: "createdAt:asc", label: "作成が古い順" },
  { value: "updatedAt:desc", label: "更新が新しい順" },
  { value: "updatedAt:asc", label: "更新が古い順" },
] as const;

function parseCsv<T extends string>(value: string | null, valid: readonly T[]): T[] {
  if (!value) return [];
  return value
    .split(",")
    .map((v) => v.trim())
    .filter((v): v is T => (valid as readonly string[]).includes(v));
}

/** 複数選択ポップオーバー（チェックボックス式） */
function MultiSelectFilter<T extends string>({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  selected: T[];
  onChange: (next: T[]) => void;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn("gap-1", selected.length > 0 && "border-blue-400 text-blue-600")}
        >
          {label}
          {selected.length > 0 && (
            <span className="text-xs tabular-nums">({selected.length})</span>
          )}
          <ChevronDown className="size-3.5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-48 p-2" align="start">
        <div className="flex flex-col gap-1">
          {options.map((opt) => {
            const checked = selected.includes(opt.value);
            return (
              <Label
                key={opt.value}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm font-normal hover:bg-slate-50"
              >
                <Checkbox
                  checked={checked}
                  onCheckedChange={(next) =>
                    onChange(
                      next === true
                        ? [...selected, opt.value]
                        : selected.filter((v) => v !== opt.value),
                    )
                  }
                />
                {opt.label}
              </Label>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function TaskFilterBar({
  tags,
  hideStatusFilter = false,
}: {
  tags: Pick<TagDto, "id" | "name" | "color">[];
  hideStatusFilter?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const statuses = parseCsv(searchParams.get("status"), TASK_STATUSES);
  const priorities = parseCsv(searchParams.get("priority"), TASK_PRIORITIES);
  const tagIds = (searchParams.get("tag") ?? "")
    .split(",")
    .map((v) => Number(v.trim()))
    .filter((n) => Number.isInteger(n) && n > 0);
  const due = searchParams.get("due") ?? "all";
  const sortKey = `${searchParams.get("sort") ?? "dueDate"}:${searchParams.get("order") ?? "asc"}`;

  const push = (updates: Record<string, string | null>) => {
    router.push(`${pathname}${buildQuery(searchParams, updates)}`);
  };

  const hasFilter =
    statuses.length > 0 || priorities.length > 0 || tagIds.length > 0 || due !== "all";

  const chips: { key: string; label: string; onRemove: () => void }[] = [];
  if (statuses.length > 0) {
    chips.push({
      key: "status",
      label: `ステータス: ${statuses.map((s) => STATUS_LABELS[s as TaskStatus]).join(",")}`,
      onRemove: () => push({ status: null }),
    });
  }
  if (priorities.length > 0) {
    chips.push({
      key: "priority",
      label: `優先度: ${priorities.map((p) => PRIORITY_LABELS[p as TaskPriority]).join(",")}`,
      onRemove: () => push({ priority: null }),
    });
  }
  if (tagIds.length > 0) {
    chips.push({
      key: "tag",
      label: `タグ: ${tagIds
        .map((id) => tags.find((t) => t.id === id)?.name ?? `#${id}`)
        .join(",")}`,
      onRemove: () => push({ tag: null }),
    });
  }
  if (due !== "all") {
    chips.push({
      key: "due",
      label: `期限: ${DUE_OPTIONS.find((o) => o.value === due)?.label ?? due}`,
      onRemove: () => push({ due: null }),
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {!hideStatusFilter && (
          <MultiSelectFilter
            label="ステータス"
            options={TASK_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))}
            selected={statuses}
            onChange={(next) => push({ status: next.length > 0 ? next.join(",") : null })}
          />
        )}
        <MultiSelectFilter
          label="優先度"
          options={TASK_PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABELS[p] }))}
          selected={priorities}
          onChange={(next) => push({ priority: next.length > 0 ? next.join(",") : null })}
        />
        {tags.length > 0 && (
          <MultiSelectFilter
            label="タグ"
            options={tags.map((t) => ({ value: String(t.id), label: t.name }))}
            selected={tagIds.map(String)}
            onChange={(next) => push({ tag: next.length > 0 ? next.join(",") : null })}
          />
        )}
        <Select value={due} onValueChange={(v) => push({ due: v === "all" ? null : v })}>
          <SelectTrigger
            size="sm"
            className={cn("gap-1", due !== "all" && "border-blue-400 text-blue-600")}
            aria-label="期限で絞り込み"
          >
            <span className="text-xs text-slate-500">期限:</span>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {DUE_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {hasFilter && (
          <Button
            variant="ghost"
            size="sm"
            className="text-slate-500"
            onClick={() => push({ status: null, priority: null, tag: null, due: null })}
          >
            <X className="size-3.5" />
            条件クリア
          </Button>
        )}
        <div className="ml-auto flex items-center gap-1.5">
          <span className="text-xs text-slate-500">並び替え:</span>
          <Select
            value={sortKey}
            onValueChange={(v) => {
              const [sort, order] = v.split(":");
              push({ sort, order });
            }}
          >
            <SelectTrigger size="sm" aria-label="並び替え">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-slate-400">適用中:</span>
          {chips.map((chip) => (
            <span
              key={chip.key}
              className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
            >
              {chip.label}
              <button
                type="button"
                onClick={chip.onRemove}
                className="rounded-full hover:bg-slate-200"
                aria-label={`${chip.label} を解除`}
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
