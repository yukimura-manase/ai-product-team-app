// 優先度アイコン + ラベル（UIコンポーネント仕様 3.4。塗りは使わず文字色のみ）

import { ChevronDown, ChevronsUp, Minus } from "lucide-react";
import { PRIORITY_COLORS, PRIORITY_LABELS, type TaskPriority } from "@/lib/constants";
import { cn } from "@/lib/utils";

const ICONS = {
  HIGH: ChevronsUp,
  MEDIUM: Minus,
  LOW: ChevronDown,
} as const;

export function PriorityBadge({
  priority,
  showLabel = true,
}: {
  priority: TaskPriority;
  showLabel?: boolean;
}) {
  const Icon = ICONS[priority];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-xs",
        PRIORITY_COLORS[priority].text,
      )}
      title={`優先度: ${PRIORITY_LABELS[priority]}`}
    >
      <Icon className="size-3.5" />
      {showLabel && PRIORITY_LABELS[priority]}
    </span>
  );
}
