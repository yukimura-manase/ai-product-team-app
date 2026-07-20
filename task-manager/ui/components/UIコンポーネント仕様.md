# UIコンポーネント仕様 — 個人タスク管理ツール（仮称）

| 項目 | 内容 |
| --- | --- |
| ドキュメント名 | デザイントークン・共通UIコンポーネント仕様 |
| 版数 | 1.0 |
| 作成日 | 2026-07-19 |
| 作成者 | UXデザイナー |
| 参照 | `要件定義書.md` v1.0、`技術仕様書.md` v1.0（Tailwind CSS 4.x + shadcn/ui）、`ui/wireframes/` 一式 |

対象はライトモードのみ・日本語UI。コンポーネントは shadcn/ui（Radix ベース）をローカルコードとして取り込み、本書のトークンで着色する。

---

## 1. デザイントークン

### 1.1 カラーパレット（Tailwind クラス指定）

**ベース色**

| 用途 | クラス |
| --- | --- |
| 画面背景 | `bg-slate-50` |
| カード・テーブル背景 | `bg-white` |
| 罫線・区切り | `border-slate-200` |
| 本文テキスト | `text-slate-800` |
| 補助テキスト（説明・タイムスタンプ） | `text-slate-500` |
| 無効・完了系テキスト | `text-slate-400` |
| プライマリ（ボタン・リンク・今日マーカー） | `bg-blue-600` / `hover:bg-blue-700` / `text-blue-600` |
| フォーカスリング | `ring-2 ring-blue-500 ring-offset-2` |

**ステータス 4 色（F-03）** — ドット + バッジで使用

| ステータス | ドット | バッジ（背景 / 文字） |
| --- | --- | --- |
| 未着手 (TODO) | `bg-slate-400` | `bg-slate-100 text-slate-700` |
| 進行中 (DOING) | `bg-blue-500` | `bg-blue-100 text-blue-700` |
| 保留 (PENDING) | `bg-violet-500` | `bg-violet-100 text-violet-700` |
| 完了 (DONE) | `bg-green-500` | `bg-green-100 text-green-700` |

**優先度 3 色（F-04）** — アイコン + 文字色で使用（背景塗りは使わず、期限警告の「塗り」と視覚的役割を分離する）

| 優先度 | アイコン | 文字・アイコン色 |
| --- | --- | --- |
| 高 (HIGH) | ▲（ChevronsUp） | `text-red-500` |
| 中 (MID) | ─（Minus） | `text-yellow-600` |
| 低 (LOW) | ▽（ChevronDown) | `text-slate-400` |

**期限強調 2 色（F-12）** — リスト / カンバン / カレンダーで共通

| 状態 | 主色 | 適用（3 表示で一貫） |
| --- | --- | --- |
| 期限切れ（警告） | `red-600` | 日付文字 `text-red-600 font-medium` + AlertCircle アイコン + 行/カード左帯 `border-l-4 border-red-500` + 薄背景 `bg-red-50`。カレンダーのバーのみ `bg-red-600 text-white` |
| 本日期限（注意） | `orange-600` | 日付文字 `text-orange-600 font-medium` + Clock アイコン + 左帯 `border-l-4 border-orange-400` + `bg-orange-50`。カレンダーのバーは `bg-orange-100 text-orange-800` |

> 衝突回避ルール: 赤系は「優先度: 高」と「期限切れ」の双方で使うため、優先度は**アイコン+文字色のみ（塗りなし）**、期限警告は**塗り（帯・背景）+専用アイコン**と表現手段を分ける。判定は `lib/date.ts` の共通関数のみを使用し、完了・アーカイブ済みには適用しない。

**タグプリセット 8 色（F-10）**

`blue / green / red / orange / violet / pink / teal / gray`（各 `bg-{color}-100 text-{color}-700`）。既定色は `gray`。

### 1.2 タイポグラフィ

| 用途 | クラス |
| --- | --- |
| フォントファミリ | システムフォントスタック（`font-sans`。日本語はローカルの Hiragino / Noto Sans JP / Meiryo にフォールバック。外部フォント配信は使わない = 外部通信ゼロ方針） |
| 画面タイトル | `text-xl font-semibold` |
| セクション見出し・モーダルタイトル | `text-lg font-semibold` |
| 本文・タスクタイトル | `text-sm`（タスクタイトルは `font-medium`） |
| バッジ・補助情報 | `text-xs` |
| 数値バッジ（件数） | `text-xs tabular-nums` |

### 1.3 余白・形状ルール

| 項目 | ルール |
| --- | --- |
| 基本スケール | Tailwind 4px 刻み。コンポーネント内は `p-2`〜`p-4`、セクション間は `gap-4`〜`gap-6`、ページ余白は `p-6` |
| リスト行の高さ | `h-12`（クリックしやすさと一覧密度のバランス） |
| 角丸 | カード・入力 `rounded-lg`、バッジ・チップ `rounded-full`、モーダル `rounded-xl` |
| 影 | 通常カード `shadow-sm`、ドラッグ中カード `shadow-lg`、モーダル/パネル `shadow-xl` |

---

## 2. 共通コンポーネント一覧

| コンポーネント | 役割 | shadcn/ui ベース | 使用画面 |
| --- | --- | --- | --- |
| AppSidebar | ナビ（ビュー切替・プロジェクト・タグ） | — (nav + Button) | 全画面 |
| AppHeader | 画面タイトル + 新規タスクボタン | Button | 全画面 |
| TaskRow | リストの 1 行 | Table (Row) | S-01, S-08 |
| TaskCard | カンバンのカード | Card | S-02 |
| CalendarTaskBar | カレンダーセル内のタスクバー | — (button) | S-03 |
| StatusBadge | ステータス表示バッジ | Badge | S-01, S-05, S-08 |
| StatusSelect | その場ステータス変更セレクト | Select | S-01, S-04, S-05 |
| PriorityBadge | 優先度アイコン+ラベル | — (span + lucide) | S-01, S-02, S-05 |
| PrioritySegment | 優先度 3 値のセグメント選択 | ToggleGroup | S-04 |
| DueDateBadge | 期限表示（強調状態を内包） | Badge | S-01, S-02, S-03, S-05 |
| TagChip | 色付きタグチップ | Badge | S-01, S-02, S-05, S-07, サイドバー |
| TagMultiSelect | タグ複数選択+即席作成 | Command + Popover | S-04 |
| FilterBar | 絞り込み+適用中チップ+並び替え | Popover, Checkbox, Select | S-01, S-02 |
| SortSelect | 並び替えセレクト | Select | S-01 |
| TaskFormModal | S-04 の実体 | Dialog, Input, Textarea | 全画面から起動 |
| TaskDetailPanel | S-05 の実体 | Sheet | S-01, S-02, S-03, S-08 |
| TagManagerModal | S-07 の実体 | Dialog | サイドバーから起動 |
| KanbanColumn | ボードの 1 列（ドロップ領域） | — (dnd-kit) | S-02 |
| CalendarGrid | 月間グリッド | — (date-fns 自前) | S-03 |
| EmptyState | 空状態（理由+次の操作） | — (div + Button) | S-01, S-02, S-03, S-06, S-08 |
| ConfirmDialog | 破壊的操作の確認 | AlertDialog | 削除・アーカイブ系 |
| Toast | 操作結果通知（取り消し付き） | Sonner (shadcn 推奨) | 全画面 |

---

## 3. 主要コンポーネント props 仕様

共通型（`schema.prisma` の enum と一致させ、`lib/constants.ts` に一元定義）:

```ts
type Status = "TODO" | "DOING" | "PENDING" | "DONE";
type Priority = "HIGH" | "MID" | "LOW";
/** lib/date.ts の判定結果。完了・アーカイブ済みは常に "none" */
type DueState = "overdue" | "today" | "none";

interface TaskSummary {
  id: string;
  title: string;
  status: Status;
  priority: Priority;
  dueDate: Date | null;
  isArchived: boolean;
  project: { id: string; name: string } | null;
  tags: { id: string; name: string; color: TagColor }[];
}
type TagColor = "blue" | "green" | "red" | "orange" | "violet" | "pink" | "teal" | "gray";
```

### 3.1 TaskRow（S-01 / S-08）

```ts
interface TaskRowProps {
  task: TaskSummary;
  dueState: DueState;                       // 表示バリエーションを決定
  onOpenDetail: (id: string) => void;       // 行クリック
  onStatusChange: (id: string, next: Status) => void; // 行内セレクト
  onEdit?: (id: string) => void;            // ホバー時 ✎
  onDelete?: (id: string) => void;          // ホバー時 🗑
  variant?: "default" | "archive";          // archive: 操作なし+解除ボタンのみ
}
```

表示バリエーション: `overdue`（左帯赤 + `bg-red-50`）/ `today`（左帯橙 + `bg-orange-50`）/ 完了（打消線 + `text-slate-400`、強調なし）/ `archive`（全体グレー・StatusSelect 非表示）。

### 3.2 TaskCard（S-02）

```ts
interface TaskCardProps {
  task: TaskSummary;
  dueState: DueState;
  isDragging?: boolean;        // dnd-kit から。true で shadow-lg + rotate-1、元位置は opacity-40
  showProject?: boolean;       // 「すべて」表示時のみ true
  onOpenDetail: (id: string) => void;
}
```

### 3.3 StatusBadge / StatusSelect

```ts
interface StatusBadgeProps { status: Status; size?: "sm" | "md" }
interface StatusSelectProps {
  value: Status;
  onChange: (next: Status) => void;
  stopPropagation?: boolean;   // 行クリック（詳細オープン）との競合防止。既定 true
}
```

### 3.4 PriorityBadge / DueDateBadge

```ts
interface PriorityBadgeProps { priority: Priority; showLabel?: boolean } // showLabel=false でアイコンのみ（カード用）

interface DueDateBadgeProps {
  dueDate: Date | null;        // null は「期限なし」薄字 or 非表示
  dueState: DueState;          // overdue: 赤+AlertCircle / today: 橙+Clock「今日」
  format?: "relative" | "absolute"; // relative: 今日/明日/M/d、absolute: yyyy/MM/dd（S-05 は併記）
}
```

### 3.5 TagChip

```ts
interface TagChipProps {
  tag: { id: string; name: string; color: TagColor };
  onRemove?: () => void;       // 指定時のみ ✕ を表示（S-04 フォーム内）
  onClick?: () => void;        // サイドバーでの絞り込みトグル
  selected?: boolean;          // 絞り込み適用中はリング表示
}
```

### 3.6 FilterBar（S-01 / S-02）

```ts
interface FilterValue {
  statuses: Status[];
  priorities: Priority[];
  tagIds: string[];
  due: "overdue" | "today" | "thisWeek" | "none" | "all";
}
interface FilterBarProps {
  value: FilterValue;
  onChange: (next: FilterValue) => void;  // URL クエリへ反映（技術仕様 F-08 準拠）
  hideStatusFilter?: boolean;             // S-02 では列自体がステータスのため true
  sort?: { key: "dueDate" | "priority" | "createdAt" | "updatedAt"; order: "asc" | "desc" };
  onSortChange?: (s: NonNullable<FilterBarProps["sort"]>) => void;
}
```

### 3.7 EmptyState

```ts
interface EmptyStateProps {
  icon: LucideIcon;
  title: string;               // 例: 「表示できるタスクがありません」
  description?: string;        // 理由・次にすべきこと
  actions?: { label: string; onClick: () => void; variant?: "default" | "outline" }[];
}
```

### 3.8 ConfirmDialog

```ts
interface ConfirmDialogProps {
  open: boolean;
  title: string;               // 例: 「タスクを削除しますか？」
  description: string;         // 影響の明示。例: 「この操作は取り消せません」
  confirmLabel: string;        // 動詞で書く。「削除する」「アーカイブする」
  destructive?: boolean;       // true で確認ボタンを bg-red-600 に
  choices?: { key: string; label: string }[]; // プロジェクト削除の 3 択等
  onConfirm: (choiceKey?: string) => void;
  onCancel: () => void;
}
```

---

## 4. インタラクション仕様

### 4.1 ホバー

| 対象 | 挙動 |
| --- | --- |
| タスク行 | `hover:bg-slate-50`（強調行は色を維持し `brightness` を僅かに変化）+ 行末に ✎ / 🗑 をフェードイン。カーソル `pointer` |
| タスクカード | `hover:shadow-md hover:border-slate-300`。カーソルは `grab` |
| ボタン・ナビ項目 | shadcn/ui 既定（背景 1 段階濃色）。ナビ現在地は hover と別に `bg-slate-200 font-medium` |
| アイコンボタン | Tooltip（500ms 遅延）でラベル表示。アイコンのみのボタンには必ず付ける（NF-02） |

### 4.2 ドラッグ&ドロップ中（S-02）

| 要素 | 見た目 |
| --- | --- |
| 掴んだカード（DragOverlay） | `shadow-lg rotate-1 scale-[1.02]`、カーソル `grabbing` |
| 元の位置 | `opacity-40` で残す |
| ドロップ可能列 | 列背景 `bg-slate-100`、挿入位置に高さ分の破線プレースホルダ `border-2 border-dashed border-slate-300 rounded-lg` |
| ドロップ確定 | カードが着地アニメーション（150ms）→ Server Action 保存 → 失敗時は元列に戻し、エラートースト |
| キャンセル | `Esc` または列外ドロップで元位置に戻る |

### 4.3 トースト通知（Sonner・画面右下・4 秒）

使う場面 = 「画面の見た目だけでは完了が伝わりにくい操作」の成功通知と、取り消し導線の提供。

| 操作 | 文言例 | 取り消しボタン |
| --- | --- | --- |
| タスク作成 | タスク「○○」を作成しました | — |
| ステータス変更（行内 / D&D / パネル） | ステータスを「進行中」に変更しました | ○（元に戻す） |
| タスク削除 | タスクを削除しました | —（事前確認で担保） |
| アーカイブ / 解除 | アーカイブしました / 解除しました | ○（元に戻す） |
| 保存失敗（通信・検証以外の例外） | 保存に失敗しました。もう一度お試しください | —（エラーは赤トースト） |

使わない場面: 入力検証エラー（フォーム内インライン表示）、絞り込み・並び替え・ビュー切替（結果が画面に即時見えるため通知不要）。

### 4.4 確認ダイアログ（ConfirmDialog）を出す操作の一覧

原則: **元に戻せない操作のみ**に出す。可逆な操作はダイアログを出さず「トースト + 元に戻す」で軽く済ませる（NF-02: クリック数最小化）。

| 操作 | 内容 | 補足 |
| --- | --- | --- |
| タスク削除（S-01 行 / S-05） | 「タスク『○○』を削除しますか？ この操作は取り消せません」 | destructive |
| プロジェクト削除（S-06） | 配下タスク件数を明示し 3 択: タスクごと削除 / タスクを未所属にして削除 / キャンセル | F-01 要件 |
| タグ削除（S-07） | 「n 件のタスクからこのタグが外れます」 | タグ自体の削除は不可逆 |
| 完了タスクの一括アーカイブ（S-02 完了列） | 対象件数を明示 | 件数が多く影響範囲が見えにくいため例外的に確認 |
| 編集モーダルの破棄（S-04） | 未保存変更がある状態で閉じる操作をしたときのみ | 変更なしなら即閉じ |

確認**しない**操作（明示）: 単一タスクのアーカイブ / 解除、ステータス変更、絞り込みクリア — いずれも可逆のため。

### 4.5 キーボード・フォーカス

| 操作 | 挙動 |
| --- | --- |
| `N` | どの画面でも S-04 新規作成モーダルを開く（入力中は無効） |
| `Esc` | モーダル / パネル / ポップオーバーを閉じる（Radix 既定） |
| `Enter`（S-04） | 保存（メモ欄除く） |
| フォーカス | すべての操作要素に `focus-visible:ring`（1.1 のフォーカスリング）。モーダル内フォーカストラップは Radix 既定に従う |
