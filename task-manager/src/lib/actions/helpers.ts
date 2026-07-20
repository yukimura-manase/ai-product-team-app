// Server Actions 共通ヘルパー（"use server" ファイルからのみ import する）

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z, type ZodError } from "zod";
import type { ActionResult } from "@/lib/types";

/** タスク系更新後の再検証対象（システム設計書 4.2） */
export function revalidateTaskPages(): void {
  for (const path of ["/", "/board", "/calendar", "/archive"]) {
    revalidatePath(path);
  }
}

/** プロジェクト系更新後の再検証対象（タスク系 + /projects） */
export function revalidateProjectPages(): void {
  revalidateTaskPages();
  revalidatePath("/projects");
}

/** Zod 検証失敗 → ActionResult（API設計書 5.2） */
export function validationError(error: ZodError): ActionResult<never> {
  const { fieldErrors } = z.flattenError(error);
  return {
    ok: false,
    message: "入力内容を確認してください",
    fieldErrors: Object.fromEntries(
      Object.entries(fieldErrors).filter(([, v]) => Array.isArray(v) && v.length > 0),
    ) as Record<string, string[]>,
  };
}

/** ID 検証失敗（API設計書 6.5） */
export function invalidIdError(): ActionResult<never> {
  return { ok: false, message: "対象の指定が不正です" };
}

/**
 * Prisma の既知エラーを ActionResult へ変換する（API設計書 5.2）。
 * 変換できない（予期しない）エラーは再 throw し、エラーバウンダリに委ねる。
 */
export function toActionError(e: unknown): ActionResult<never> {
  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    console.error(`[action] Prisma error ${e.code}:`, e.message);
    if (e.code === "P2025") {
      return { ok: false, message: "対象が見つかりません。画面を再読み込みしてください" };
    }
    if (e.code === "P2003") {
      return { ok: false, message: "指定したプロジェクトまたはタグが存在しません" };
    }
  }
  throw e;
}

/** unique 違反（P2002）かどうか */
export function isUniqueViolation(e: unknown): boolean {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
}
