"use client";

// 前月 / 翌月 / 今日に戻る ナビゲーション（ワイヤーフレーム S-03）

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { addMonths, format, parseISO, subMonths } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getCurrentMonth } from "@/lib/date";
import { Button } from "@/components/ui/button";
import { buildQuery } from "@/lib/query-string";

export function CalendarNav({ month }: { month: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const first = parseISO(`${month}-01`);

  const go = (next: string | null) => {
    router.push(`${pathname}${buildQuery(searchParams, { month: next, task: null })}`);
  };

  return (
    <div className="flex items-center justify-center gap-4">
      <Button
        variant="outline"
        size="sm"
        onClick={() => go(format(subMonths(first, 1), "yyyy-MM"))}
      >
        <ChevronLeft className="size-4" />
        前月
      </Button>
      <h2 className="min-w-32 text-center text-lg font-semibold text-slate-800">
        {format(first, "yyyy年 M月")}
      </h2>
      <Button
        variant="outline"
        size="sm"
        onClick={() => go(format(addMonths(first, 1), "yyyy-MM"))}
      >
        翌月
        <ChevronRight className="size-4" />
      </Button>
      {month !== getCurrentMonth() && (
        <Button variant="ghost" size="sm" onClick={() => go(null)}>
          今日に戻る
        </Button>
      )}
    </div>
  );
}
