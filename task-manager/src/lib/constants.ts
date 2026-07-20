// ステータス・優先度・色の対応表（単一の真実の源）
// 参照: docs/03_design/DB設計書.md 4.1 / ui/components/UIコンポーネント仕様.md 1.1

export const TASK_STATUSES = ["TODO", "IN_PROGRESS", "ON_HOLD", "DONE"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ["HIGH", "MEDIUM", "LOW"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: "未着手",
  IN_PROGRESS: "進行中",
  ON_HOLD: "保留",
  DONE: "完了",
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  HIGH: "高",
  MEDIUM: "中",
  LOW: "低",
};

// ステータス 4 色（ドット + バッジ。UIコンポーネント仕様 1.1）
export const STATUS_COLORS: Record<TaskStatus, { dot: string; badge: string }> = {
  TODO: { dot: "bg-slate-400", badge: "bg-slate-100 text-slate-700" },
  IN_PROGRESS: { dot: "bg-blue-500", badge: "bg-blue-100 text-blue-700" },
  ON_HOLD: { dot: "bg-violet-500", badge: "bg-violet-100 text-violet-700" },
  DONE: { dot: "bg-green-500", badge: "bg-green-100 text-green-700" },
};

// 優先度 3 色（アイコン + 文字色のみ。背景塗りは期限警告と役割分離）
export const PRIORITY_COLORS: Record<TaskPriority, { text: string }> = {
  HIGH: { text: "text-red-500" },
  MEDIUM: { text: "text-yellow-600" },
  LOW: { text: "text-slate-400" },
};

// 優先度の論理順（並び替え用。DB設計書 5章: 辞書順が論理順と一致しないため）
export const PRIORITY_ORDER: Record<TaskPriority, number> = {
  HIGH: 0,
  MEDIUM: 1,
  LOW: 2,
};

// 期限強調 2 色（F-12。リスト / カンバン / カレンダー共通）
export const DUE_STATE_COLORS = {
  overdue: {
    text: "text-red-600 font-medium",
    bar: "border-l-4 border-red-500",
    bg: "bg-red-50",
  },
  today: {
    text: "text-orange-600 font-medium",
    bar: "border-l-4 border-orange-400",
    bg: "bg-orange-50",
  },
} as const;

// タグプリセット 8 色（F-10。DB には hex を保存し、表示はクラスで行う）
export type TagColorName =
  | "blue"
  | "green"
  | "red"
  | "orange"
  | "violet"
  | "pink"
  | "teal"
  | "gray";

export const TAG_COLOR_PRESETS: Record<
  TagColorName,
  { hex: string; badge: string }
> = {
  blue: { hex: "#3B82F6", badge: "bg-blue-100 text-blue-700" },
  green: { hex: "#22C55E", badge: "bg-green-100 text-green-700" },
  red: { hex: "#EF4444", badge: "bg-red-100 text-red-700" },
  orange: { hex: "#F97316", badge: "bg-orange-100 text-orange-700" },
  violet: { hex: "#8B5CF6", badge: "bg-violet-100 text-violet-700" },
  pink: { hex: "#EC4899", badge: "bg-pink-100 text-pink-700" },
  teal: { hex: "#14B8A6", badge: "bg-teal-100 text-teal-700" },
  gray: { hex: "#6B7280", badge: "bg-gray-100 text-gray-700" },
};

export const DEFAULT_TAG_COLOR = TAG_COLOR_PRESETS.gray.hex; // "#6B7280"

/** hex からバッジ用クラスを引く（未知の色は gray 扱い） */
export function tagBadgeClass(hex: string): string {
  const preset = Object.values(TAG_COLOR_PRESETS).find(
    (p) => p.hex.toLowerCase() === hex.toLowerCase(),
  );
  return (preset ?? TAG_COLOR_PRESETS.gray).badge;
}
