// 色付きタグチップ（UIコンポーネント仕様 3.5）

import { X } from "lucide-react";
import { tagBadgeClass } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function TagChip({
  tag,
  onRemove,
  onClick,
  selected,
}: {
  tag: { id: number; name: string; color: string };
  onRemove?: () => void;
  onClick?: () => void;
  selected?: boolean;
}) {
  const Comp = onClick ? "button" : "span";
  return (
    <Comp
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs",
        tagBadgeClass(tag.color),
        onClick && "cursor-pointer hover:brightness-95",
        selected && "ring-2 ring-blue-500 ring-offset-1",
      )}
    >
      {tag.name}
      {onRemove && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="rounded-full hover:bg-black/10"
          aria-label={`タグ「${tag.name}」を外す`}
        >
          <X className="size-3" />
        </button>
      )}
    </Comp>
  );
}
