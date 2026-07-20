// ステータス色分けバッジ（UIコンポーネント仕様 3.3）

import { STATUS_COLORS, STATUS_LABELS, type TaskStatus } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function StatusBadge({
  status,
  size = "md",
}: {
  status: TaskStatus;
  size?: "sm" | "md";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-medium",
        STATUS_COLORS[status].badge,
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-0.5 text-xs",
      )}
    >
      <span className={cn("size-1.5 rounded-full", STATUS_COLORS[status].dot)} />
      {STATUS_LABELS[status]}
    </span>
  );
}
