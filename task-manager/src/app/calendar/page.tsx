// S-03 カレンダー画面 … F-09, F-12
// グリッドは前月末・翌月頭の日も表示するため、前後月も含めて取得して日付で束ねる

import { addMonths, format, parseISO, subMonths } from "date-fns";
import { CalendarNav } from "@/components/calendar/calendar-nav";
import { MonthGrid } from "@/components/calendar/month-grid";
import { TaskDetailPanel } from "@/components/task/task-detail-panel";
import { getProjects } from "@/lib/queries/projects";
import { getTags } from "@/lib/queries/tags";
import { getTaskById, getTasksForMonth } from "@/lib/queries/tasks";
import {
  parseMonthParam,
  parseTaskFilter,
  parseTaskIdParam,
  type RawSearchParams,
} from "@/lib/validation/task";

export const dynamic = "force-dynamic";

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const params = await searchParams;
  const month = parseMonthParam(params);
  const filter = parseTaskFilter(params);
  const taskId = parseTaskIdParam(params);

  const first = parseISO(`${month}-01`);
  const monthFilter = { projectId: filter.projectId, tagIds: filter.tagIds };
  const [prev, current, next, projects, tags, detail] = await Promise.all([
    getTasksForMonth(format(subMonths(first, 1), "yyyy-MM"), monthFilter),
    getTasksForMonth(month, monthFilter),
    getTasksForMonth(format(addMonths(first, 1), "yyyy-MM"), monthFilter),
    getProjects(),
    getTags(),
    taskId ? getTaskById(taskId) : Promise.resolve(null),
  ]);

  const tasks = [...prev, ...current, ...next];
  const projectOptions = projects.map(({ id, name }) => ({ id, name }));

  return (
    <div className="flex flex-col gap-4">
      <CalendarNav month={month} />
      <MonthGrid month={month} tasks={tasks} projects={projectOptions} tags={tags} />
      {taskId !== undefined && (
        <TaskDetailPanel task={detail} projects={projectOptions} tags={tags} />
      )}
    </div>
  );
}
