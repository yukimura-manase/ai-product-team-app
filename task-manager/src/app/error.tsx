"use client";

// ルートエラーバウンダリ（システム設計書 6.2）

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-24">
      <h2 className="text-lg font-semibold text-slate-800">エラーが発生しました</h2>
      <p className="text-sm text-slate-500">
        問題が続く場合はアプリを再起動してください。
      </p>
      <Button onClick={reset} variant="outline">
        再試行
      </Button>
    </div>
  );
}
