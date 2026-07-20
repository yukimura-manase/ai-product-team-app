"use server";

// タグ系 Server Actions（API設計書 A-10〜A-12）

import { prisma } from "@/lib/db";
import type { ActionResult, TagInput } from "@/lib/types";
import { idSchema } from "@/lib/validation/common";
import { tagInputSchema } from "@/lib/validation/tag";
import {
  invalidIdError,
  isUniqueViolation,
  revalidateTaskPages,
  toActionError,
  validationError,
} from "@/lib/actions/helpers";

const DUPLICATE_TAG_MESSAGE = "同じ名前のタグが既に存在します";

// A-10 タグ作成
export async function createTag(input: TagInput): Promise<ActionResult<{ id: number }>> {
  const parsed = tagInputSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const tag = await prisma.tag.create({ data: parsed.data });
    revalidateTaskPages();
    return { ok: true, data: { id: tag.id } };
  } catch (e) {
    if (isUniqueViolation(e)) {
      return {
        ok: false,
        message: DUPLICATE_TAG_MESSAGE,
        fieldErrors: { name: [DUPLICATE_TAG_MESSAGE] },
      };
    }
    return toActionError(e);
  }
}

// A-11 タグ更新（名称・色変更）
export async function updateTag(id: number, input: TagInput): Promise<ActionResult> {
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return invalidIdError();
  const parsed = tagInputSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  try {
    await prisma.tag.update({ where: { id: parsedId.data }, data: parsed.data });
    revalidateTaskPages();
    return { ok: true, data: undefined };
  } catch (e) {
    if (isUniqueViolation(e)) {
      return {
        ok: false,
        message: DUPLICATE_TAG_MESSAGE,
        fieldErrors: { name: [DUPLICATE_TAG_MESSAGE] },
      };
    }
    return toActionError(e);
  }
}

// A-12 タグ削除（TaskTag は CASCADE で自動削除。タスク本体には影響しない）
export async function deleteTag(id: number): Promise<ActionResult> {
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return invalidIdError();
  try {
    await prisma.tag.delete({ where: { id: parsedId.data } });
    revalidateTaskPages();
    return { ok: true, data: undefined };
  } catch (e) {
    return toActionError(e);
  }
}
