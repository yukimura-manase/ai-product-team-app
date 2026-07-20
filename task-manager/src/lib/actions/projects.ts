"use server";

// プロジェクト系 Server Actions（API設計書 A-01〜A-03）

import { prisma } from "@/lib/db";
import type { ActionResult, DeleteProjectOptions, ProjectInput } from "@/lib/types";
import { idSchema } from "@/lib/validation/common";
import { deleteProjectOptionsSchema, projectInputSchema } from "@/lib/validation/project";
import {
  invalidIdError,
  revalidateProjectPages,
  toActionError,
  validationError,
} from "@/lib/actions/helpers";

// A-01 プロジェクト作成
export async function createProject(
  input: ProjectInput,
): Promise<ActionResult<{ id: number }>> {
  const parsed = projectInputSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const project = await prisma.project.create({ data: parsed.data });
    revalidateProjectPages();
    return { ok: true, data: { id: project.id } };
  } catch (e) {
    return toActionError(e);
  }
}

// A-02 プロジェクト更新
export async function updateProject(id: number, input: ProjectInput): Promise<ActionResult> {
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return invalidIdError();
  const parsed = projectInputSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  try {
    await prisma.project.update({ where: { id: parsedId.data }, data: parsed.data });
    revalidateProjectPages();
    return { ok: true, data: undefined };
  } catch (e) {
    return toActionError(e);
  }
}

// A-03 プロジェクト削除（cascade: 配下タスクごと削除 / detach: タスクを未所属で残す）
export async function deleteProject(
  id: number,
  options: DeleteProjectOptions,
): Promise<ActionResult> {
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return invalidIdError();
  const parsedOptions = deleteProjectOptionsSchema.safeParse(options);
  if (!parsedOptions.success) return validationError(parsedOptions.error);

  try {
    if (parsedOptions.data.mode === "cascade") {
      await prisma.$transaction([
        prisma.task.deleteMany({ where: { projectId: parsedId.data } }),
        prisma.project.delete({ where: { id: parsedId.data } }),
      ]);
    } else {
      // FK の ON DELETE SET NULL により配下タスクは未所属化される（DB設計書 6.1）
      await prisma.project.delete({ where: { id: parsedId.data } });
    }
    revalidateProjectPages();
    return { ok: true, data: undefined };
  } catch (e) {
    return toActionError(e);
  }
}
