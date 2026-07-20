"use server";

// タスク系 Server Actions（API設計書 A-04〜A-09）

import { prisma } from "@/lib/db";
import type { ActionResult, TaskInput } from "@/lib/types";
import { idSchema } from "@/lib/validation/common";
import { taskInputSchema, taskStatusSchema } from "@/lib/validation/task";
import {
  invalidIdError,
  revalidateTaskPages,
  toActionError,
  validationError,
} from "@/lib/actions/helpers";

// A-04 タスク作成
export async function createTask(input: TaskInput): Promise<ActionResult<{ id: number }>> {
  const parsed = taskInputSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const { tagIds, ...data } = parsed.data;
  try {
    const task = await prisma.task.create({
      data: {
        ...data,
        completedAt: data.status === "DONE" ? new Date() : null,
        tags: tagIds.length > 0 ? { create: tagIds.map((tagId) => ({ tagId })) } : undefined,
      },
    });
    revalidateTaskPages();
    return { ok: true, data: { id: task.id } };
  } catch (e) {
    return toActionError(e);
  }
}

// A-05 タスク更新（tagIds は全置換）
export async function updateTask(id: number, input: TaskInput): Promise<ActionResult> {
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return invalidIdError();
  const parsed = taskInputSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const { tagIds, ...data } = parsed.data;
  try {
    const current = await prisma.task.findUnique({
      where: { id: parsedId.data },
      select: { status: true, completedAt: true },
    });
    if (!current) {
      return { ok: false, message: "対象が見つかりません。画面を再読み込みしてください" };
    }
    // completedAt ルール（A-07 と同一）: DONE 遷移で記録、DONE 解除で null
    const completedAt =
      data.status === "DONE"
        ? current.status === "DONE"
          ? current.completedAt
          : new Date()
        : null;

    await prisma.task.update({
      where: { id: parsedId.data },
      data: {
        ...data,
        completedAt,
        tags: {
          deleteMany: {},
          create: tagIds.map((tagId) => ({ tagId })),
        },
      },
    });
    revalidateTaskPages();
    return { ok: true, data: undefined };
  } catch (e) {
    return toActionError(e);
  }
}

// A-06 タスク削除（物理削除。TaskTag は CASCADE で自動削除）
export async function deleteTask(id: number): Promise<ActionResult> {
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return invalidIdError();
  try {
    await prisma.task.delete({ where: { id: parsedId.data } });
    revalidateTaskPages();
    return { ok: true, data: undefined };
  } catch (e) {
    return toActionError(e);
  }
}

// A-07 ステータス変更（DONE 遷移で completedAt 記録、解除で null）
export async function updateTaskStatus(id: number, status: string): Promise<ActionResult> {
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return invalidIdError();
  const parsedStatus = taskStatusSchema.safeParse(status);
  if (!parsedStatus.success) return validationError(parsedStatus.error);

  try {
    const current = await prisma.task.findUnique({
      where: { id: parsedId.data },
      select: { status: true },
    });
    if (!current) {
      return { ok: false, message: "対象が見つかりません。画面を再読み込みしてください" };
    }
    if (current.status === parsedStatus.data) {
      return { ok: true, data: undefined }; // 同一ステータスは no-op
    }
    await prisma.task.update({
      where: { id: parsedId.data },
      data: {
        status: parsedStatus.data,
        completedAt: parsedStatus.data === "DONE" ? new Date() : null,
      },
    });
    revalidateTaskPages();
    return { ok: true, data: undefined };
  } catch (e) {
    return toActionError(e);
  }
}

// A-08 アーカイブ（完了タスクのみ）
export async function archiveTask(id: number): Promise<ActionResult> {
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return invalidIdError();
  try {
    const current = await prisma.task.findUnique({
      where: { id: parsedId.data },
      select: { status: true, isArchived: true },
    });
    if (!current) {
      return { ok: false, message: "対象が見つかりません。画面を再読み込みしてください" };
    }
    if (current.status !== "DONE") {
      return { ok: false, message: "完了タスクのみアーカイブできます" };
    }
    if (current.isArchived) {
      return { ok: true, data: undefined }; // 既にアーカイブ済みは no-op
    }
    await prisma.task.update({
      where: { id: parsedId.data },
      data: { isArchived: true },
    });
    revalidateTaskPages();
    return { ok: true, data: undefined };
  } catch (e) {
    return toActionError(e);
  }
}

// A-09 アーカイブ解除（ステータスは DONE のまま維持）
export async function unarchiveTask(id: number): Promise<ActionResult> {
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return invalidIdError();
  try {
    await prisma.task.update({
      where: { id: parsedId.data },
      data: { isArchived: false },
    });
    revalidateTaskPages();
    return { ok: true, data: undefined };
  } catch (e) {
    return toActionError(e);
  }
}
