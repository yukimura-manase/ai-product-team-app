// タスク入力検証・URLクエリ検証（API設計書 6.2 / 6.4 — A-04, A-05, A-07, Q-01, Q-03）

import { isValid, parseISO } from "date-fns";
import { z } from "zod";
import { TASK_PRIORITIES, TASK_STATUSES } from "@/lib/constants";
import { getCurrentMonth } from "@/lib/date";
import type { TaskFilter } from "@/lib/types";
import { optionalText } from "@/lib/validation/common";

// ---------- フォーム入力（失敗時はエラーを返す） ----------

const dueDateSchema = z
  .string()
  .nullish()
  .transform((v) => {
    const t = (v ?? "").trim();
    return t === "" ? null : t;
  })
  .superRefine((v, ctx) => {
    if (v === null) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) {
      ctx.addIssue({ code: "custom", message: "期限は YYYY-MM-DD 形式で入力してください" });
      return;
    }
    if (!isValid(parseISO(v))) {
      ctx.addIssue({ code: "custom", message: "存在しない日付です" });
    }
  });

export const taskInputSchema = z.object({
  title: z
    .string({ message: "タイトルを入力してください" })
    .trim()
    .min(1, "タイトルを入力してください")
    .max(100, "100文字以内で入力してください"),
  projectId: z
    .number({ message: "プロジェクトの指定が不正です" })
    .int("プロジェクトの指定が不正です")
    .positive("プロジェクトの指定が不正です")
    .nullish()
    .transform((v) => v ?? null),
  status: z.enum(TASK_STATUSES, { message: "ステータスの値が不正です" }).default("TODO"),
  priority: z.enum(TASK_PRIORITIES, { message: "優先度の値が不正です" }).default("MEDIUM"),
  dueDate: dueDateSchema,
  tagIds: z
    .array(
      z
        .number({ message: "タグの指定が不正です" })
        .int("タグの指定が不正です")
        .positive("タグの指定が不正です"),
      { message: "タグの指定が不正です" },
    )
    .default([])
    .transform((ids) => [...new Set(ids)]),
  note: optionalText(10000, "メモは10000文字以内で入力してください"),
});

export const taskStatusSchema = z.enum(TASK_STATUSES, {
  message: "ステータスの値が不正です",
});

// ---------- URLクエリ（失敗させない。不正値は既定値へフォールバック） ----------

export type RawSearchParams = Record<string, string | string[] | undefined>;

/** searchParams の値は配列になり得るため先頭のみ採用する */
const firstValue = (v: unknown): unknown => (Array.isArray(v) ? v[0] : v);

/** カンマ区切り文字列 → 許容値のみ残した配列（空なら undefined） */
function csvEnum<T extends readonly [string, ...string[]]>(values: T) {
  return z.preprocess(
    firstValue,
    z
      .string()
      .transform((s) =>
        s
          .split(",")
          .map((x) => x.trim())
          .filter((x): x is T[number] => (values as readonly string[]).includes(x)),
      )
      .transform((a) => (a.length > 0 ? a : undefined))
      .optional(),
  ).catch(undefined);
}

/** カンマ区切り文字列 → 正の整数のみ残した配列（空なら undefined） */
const csvPositiveInt = z.preprocess(
  firstValue,
  z
    .string()
    .transform((s) =>
      s
        .split(",")
        .map((x) => Number(x.trim()))
        .filter((n) => Number.isInteger(n) && n > 0),
    )
    .transform((a) => (a.length > 0 ? a : undefined))
    .optional(),
).catch(undefined);

export const taskFilterSchema = z.object({
  project: z
    .preprocess(
      firstValue,
      z.union([z.literal("none"), z.coerce.number().int().positive()]).optional(),
    )
    .catch(undefined),
  status: csvEnum(TASK_STATUSES),
  priority: csvEnum(TASK_PRIORITIES),
  tag: csvPositiveInt,
  due: z
    .preprocess(firstValue, z.enum(["overdue", "today", "week", "none"]).optional())
    .catch(undefined),
  // 既定並び順は「期限が近い順」（システム設計書 5.1 v1.1 / PM裁定）
  sort: z
    .preprocess(
      firstValue,
      z.enum(["dueDate", "priority", "createdAt", "updatedAt"]).optional(),
    )
    .catch(undefined)
    .transform((v) => v ?? ("dueDate" as const)),
  order: z
    .preprocess(firstValue, z.enum(["asc", "desc"]).optional())
    .catch(undefined)
    .transform((v) => v ?? ("asc" as const)),
  q: z
    .preprocess(firstValue, z.string().trim().min(1).max(100).optional())
    .catch(undefined),
});

/** URLクエリ（searchParams）を TaskFilter へ変換する。不正値は既定値に丸める */
export function parseTaskFilter(searchParams: RawSearchParams): TaskFilter {
  const parsed = taskFilterSchema.parse(searchParams);
  return {
    projectId: parsed.project,
    statuses: parsed.status,
    priorities: parsed.priority,
    tagIds: parsed.tag,
    due: parsed.due,
    keyword: parsed.q,
    sort: parsed.sort,
    order: parsed.order,
  };
}

/** month=YYYY-MM の検証。不正値・未指定は当月にフォールバック */
export function parseMonthParam(searchParams: RawSearchParams): string {
  return z
    .preprocess(firstValue, z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/))
    .catch(getCurrentMonth())
    .parse(searchParams.month);
}

/** task=<id>（詳細パネル開閉）の検証。不正値は undefined（パネル閉） */
export function parseTaskIdParam(searchParams: RawSearchParams): number | undefined {
  return z
    .preprocess(firstValue, z.coerce.number().int().positive().optional())
    .catch(undefined)
    .parse(searchParams.task);
}
