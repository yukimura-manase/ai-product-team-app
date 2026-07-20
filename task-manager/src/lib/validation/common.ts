import { z } from "zod";

// ID 引数（全 Action 共通。API設計書 6.5）
export const idSchema = z.coerce.number().int().positive();

/** 任意テキスト: trim 後に最大長検証し、空文字は null に正規化 */
export function optionalText(max: number, message: string) {
  return z
    .string()
    .nullish()
    .transform((v) => (v ?? "").trim())
    .pipe(z.string().max(max, message))
    .transform((v) => (v === "" ? null : v));
}
