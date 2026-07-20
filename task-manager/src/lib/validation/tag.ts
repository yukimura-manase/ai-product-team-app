// タグ入力検証（API設計書 6.3 — A-10, A-11）

import { z } from "zod";
import { DEFAULT_TAG_COLOR } from "@/lib/constants";

export const tagInputSchema = z.object({
  name: z
    .string({ message: "タグ名を入力してください" })
    .trim()
    .min(1, "タグ名を入力してください")
    .max(30, "30文字以内で入力してください"),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "色の形式が不正です")
    .default(DEFAULT_TAG_COLOR),
});
