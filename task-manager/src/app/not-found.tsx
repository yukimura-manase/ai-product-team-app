// 未定義URL用 404 ページ（システム設計書 6.2）

import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-24">
      <h2 className="text-lg font-semibold text-slate-800">ページが見つかりません</h2>
      <p className="text-sm text-slate-500">URLをご確認ください。</p>
      <Link href="/" className="text-sm text-blue-600 hover:underline">
        ホーム（タスクリスト）へ戻る
      </Link>
    </div>
  );
}
