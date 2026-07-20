// URLクエリの書き換えヘルパー（絞り込み・並び替え・パネル開閉は URL クエリで表現。システム設計書 5.1）

/** 現在のクエリに updates を適用した文字列を返す（null は削除） */
export function buildQuery(
  current: URLSearchParams | Readonly<URLSearchParams>,
  updates: Record<string, string | null>,
): string {
  const next = new URLSearchParams(current.toString());
  for (const [key, value] of Object.entries(updates)) {
    if (value === null || value === "") {
      next.delete(key);
    } else {
      next.set(key, value);
    }
  }
  const qs = next.toString();
  return qs ? `?${qs}` : "";
}
