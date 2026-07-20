// 空状態（理由 + 次の操作。UIコンポーネント仕様 3.7）

import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  children?: ReactNode; // アクションボタン群
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-slate-200 bg-white py-16">
      <Icon className="size-10 text-slate-300" />
      <p className="text-sm font-medium text-slate-700">{title}</p>
      {description && (
        <p className="max-w-sm text-center text-xs text-slate-500">{description}</p>
      )}
      {children && <div className="mt-2 flex gap-2">{children}</div>}
    </div>
  );
}
