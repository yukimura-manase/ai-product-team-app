// プロジェクト入力検証（API設計書 6.1 — A-01, A-02, A-03）

import { z } from "zod";
import { optionalText } from "@/lib/validation/common";

export const projectInputSchema = z.object({
  name: z
    .string({ message: "プロジェクト名を入力してください" })
    .trim()
    .min(1, "プロジェクト名を入力してください")
    .max(100, "100文字以内で入力してください"),
  description: optionalText(500, "500文字以内で入力してください"),
});

export const deleteProjectOptionsSchema = z.object({
  mode: z.enum(["cascade", "detach"], { message: "削除方法の指定が不正です" }),
});
