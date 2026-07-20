"use client";

// S-06 プロジェクト管理（ワイヤーフレーム S-06: インライン行追加・行内編集・2択削除）… F-01

import { useState, useTransition } from "react";
import Link from "next/link";
import { FolderPlus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createProject, deleteProject, updateProject } from "@/lib/actions/projects";
import type { ProjectWithCount } from "@/lib/types";
import { ProjectDeleteDialog } from "@/components/project/project-delete-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type EditState = { name: string; description: string };

function ProjectForm({
  initial,
  submitLabel,
  pending,
  onSubmit,
  onCancel,
  error,
}: {
  initial: EditState;
  submitLabel: string;
  pending: boolean;
  onSubmit: (value: EditState) => void;
  onCancel: () => void;
  error?: string;
}) {
  const [value, setValue] = useState(initial);
  return (
    <form
      className="flex flex-1 flex-wrap items-start gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(value);
      }}
    >
      <div className="flex flex-col gap-1">
        <Input
          autoFocus
          placeholder="プロジェクト名（必須）"
          value={value.name}
          onChange={(e) => setValue({ ...value, name: e.target.value })}
          className="w-52"
          aria-invalid={!!error}
        />
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
      <Input
        placeholder="説明（任意）"
        value={value.description}
        onChange={(e) => setValue({ ...value, description: e.target.value })}
        className="w-72"
      />
      <Button type="submit" size="sm" disabled={pending} className="bg-blue-600 hover:bg-blue-700">
        {submitLabel}
      </Button>
      <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
        キャンセル
      </Button>
    </form>
  );
}

export function ProjectManager({ projects }: { projects: ProjectWithCount[] }) {
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProjectWithCount | null>(null);
  const [formError, setFormError] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();

  const handleCreate = (value: EditState) => {
    startTransition(async () => {
      const result = await createProject({
        name: value.name,
        description: value.description === "" ? null : value.description,
      });
      if (!result.ok) {
        setFormError(result.fieldErrors?.name?.[0] ?? result.message);
        return;
      }
      setFormError(undefined);
      setAdding(false);
      toast.success(`プロジェクト「${value.name.trim()}」を作成しました`);
    });
  };

  const handleUpdate = (id: number, value: EditState) => {
    startTransition(async () => {
      const result = await updateProject(id, {
        name: value.name,
        description: value.description === "" ? null : value.description,
      });
      if (!result.ok) {
        setFormError(result.fieldErrors?.name?.[0] ?? result.message);
        return;
      }
      setFormError(undefined);
      setEditingId(null);
      toast.success("プロジェクトを保存しました");
    });
  };

  const handleDelete = (mode: "cascade" | "detach") => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    startTransition(async () => {
      const result = await deleteProject(target.id, { mode });
      setDeleteTarget(null);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success(
        mode === "cascade"
          ? `プロジェクト「${target.name}」と配下のタスクを削除しました`
          : `プロジェクト「${target.name}」を削除しました（タスクは未所属化）`,
      );
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        {!adding && (
          <Button
            onClick={() => {
              setAdding(true);
              setEditingId(null);
              setFormError(undefined);
            }}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <FolderPlus className="size-4" />
            新規プロジェクト
          </Button>
        )}
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-4">プロジェクト名</TableHead>
              <TableHead>説明</TableHead>
              <TableHead className="w-24">タスク数</TableHead>
              <TableHead className="w-24" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {adding && (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={4} className="pl-4">
                  <ProjectForm
                    initial={{ name: "", description: "" }}
                    submitLabel="追加"
                    pending={pending}
                    error={formError}
                    onSubmit={handleCreate}
                    onCancel={() => {
                      setAdding(false);
                      setFormError(undefined);
                    }}
                  />
                </TableCell>
              </TableRow>
            )}
            {projects.length === 0 && !adding && (
              <TableRow>
                <TableCell colSpan={4} className="py-10 text-center text-sm text-slate-500">
                  プロジェクトがありません。「+ 新規プロジェクト」から作成してください。
                </TableCell>
              </TableRow>
            )}
            {projects.map((project) =>
              editingId === project.id ? (
                <TableRow key={project.id} className="hover:bg-transparent">
                  <TableCell colSpan={4} className="pl-4">
                    <ProjectForm
                      initial={{
                        name: project.name,
                        description: project.description ?? "",
                      }}
                      submitLabel="保存"
                      pending={pending}
                      error={formError}
                      onSubmit={(value) => handleUpdate(project.id, value)}
                      onCancel={() => {
                        setEditingId(null);
                        setFormError(undefined);
                      }}
                    />
                  </TableCell>
                </TableRow>
              ) : (
                <TableRow key={project.id} className="group h-12">
                  <TableCell className="pl-4">
                    <Link
                      href={`/?project=${project.id}`}
                      className="text-sm font-medium text-slate-800 hover:text-blue-600 hover:underline"
                    >
                      {project.name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-xs text-slate-500">
                    {project.description ?? "—"}
                  </TableCell>
                  <TableCell className="text-xs tabular-nums text-slate-500">
                    {project.taskCount} 件
                  </TableCell>
                  <TableCell>
                    <span className="flex justify-end gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="編集"
                        onClick={() => {
                          setEditingId(project.id);
                          setAdding(false);
                          setFormError(undefined);
                        }}
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="削除"
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                        onClick={() => setDeleteTarget(project)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </span>
                  </TableCell>
                </TableRow>
              ),
            )}
          </TableBody>
        </Table>
      </div>

      <ProjectDeleteDialog
        project={deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onDelete={handleDelete}
      />
    </div>
  );
}
