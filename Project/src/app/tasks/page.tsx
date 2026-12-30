"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Flag,
  LayoutGrid,
  List,
  MessageSquare,
  Paperclip,
  Plus,
  Search,
  Table as TableIcon,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import {
  calcTaskProgress,
  formatThaiShortDate,
  getPriorityStyle,
  getStatusStyle,
} from "@/lib/utils";
import { TaskModal } from "@/components/TaskModal";
import { CreateTaskModal } from "@/components/CreateTaskModal";
import { TaskStatus } from "@/types/workspace";

const BOARD_COLUMNS: TaskStatus[] = [
  "To Do",
  "In Progress",
  "Pending Review",
  "Revision Required",
  "Blocked",
  "Completed",
];

const STATUS_LABEL_TH: Record<TaskStatus, string> = {
  "To Do": "ยังไม่เริ่ม",
  "In Progress": "กำลังทำ",
  "Pending Review": "รอตรวจสอบ",
  "Revision Required": "ต้องแก้ไข",
  Blocked: "ติดปัญหา",
  Completed: "เสร็จแล้ว",
  "On Hold": "พักไว้ก่อน",
};

const NEXT_STATUS_ACTION: Record<TaskStatus, { label: string; next: TaskStatus } | null> = {
  "To Do": { label: "เริ่มทำ", next: "In Progress" },
  "In Progress": { label: "ส่งตรวจ", next: "Pending Review" },
  "Revision Required": { label: "ส่งแก้แล้ว", next: "Pending Review" },
  Blocked: { label: "แก้ไขแล้ว", next: "In Progress" },
  "Pending Review": { label: "ปิดงานเสร็จ", next: "Completed" },
  "On Hold": { label: "ทำต่อ", next: "In Progress" },
  Completed: null,
};

type StatusFilterValue = "all" | "review" | TaskStatus;

function TaskBoardInner() {
  const searchParams = useSearchParams();
  const { tasks, departments, members, updateTaskStatus } = useWorkspace();

  const [view, setView] = useState<"board" | "list" | "table">("board");
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>("all");
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    const paramTask = searchParams.get("task");
    if (paramTask) setSelectedTaskId(paramTask);

    const paramStatus = searchParams.get("status");
    if (paramStatus) {
      setStatusFilter(paramStatus as StatusFilterValue);
    }

    const paramDept = searchParams.get("dept");
    if (paramDept) {
      setDeptFilter(paramDept);
    }
  }, [searchParams]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (deptFilter !== "all" && t.departmentId !== deptFilter) return false;
      if (statusFilter === "review") {
        if (t.status !== "Pending Review" && t.status !== "Revision Required") {
          return false;
        }
      } else if (statusFilter !== "all" && t.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.projectName.toLowerCase().includes(q)
      );
    });
  }, [tasks, deptFilter, statusFilter, search]);

  return (
    <div className="mx-auto max-w-[1400px] space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-card lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-semibold text-blue-600">
            จัดการงานและส่งตรวจ
          </p>
          <h1 className="mt-0.5 text-2xl font-bold text-slate-900">
            บอร์ดงานและติดตามความคืบหน้า
          </h1>
          <p className="text-sm text-slate-500">
            ติดตามงานข้ามแผนก พร้อม Checklist % ความคืบหน้า และการส่งตรวจงาน
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหางาน..."
              className="w-48 rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-600 focus:bg-white sm:w-60"
            />
          </div>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 outline-none"
          >
            <option value="all">ทุกกลุ่มงาน ({tasks.length})</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <button
            onClick={() => setCreateOpen(true)}
            className="flex items-center gap-1.5 rounded-xl bg-[#109B68] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#0D875A]"
          >
            <Plus className="h-4 w-4" />
            <span>สร้างงาน</span>
          </button>
        </div>
      </div>

      {/* View Switcher & Quick Status Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-card">
            {[
              { id: "board", label: "บอร์ด", icon: LayoutGrid },
              { id: "list", label: "รายการ", icon: List },
              { id: "table", label: "ตาราง", icon: TableIcon },
            ].map((v) => {
              const Icon = v.icon;
              const active = view === v.id;
              return (
                <button
                  key={v.id}
                  onClick={() => setView(v.id as typeof view)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-[#109B68] text-white"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{v.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {[
              { id: "all", label: "ทั้งหมด" },
              { id: "To Do", label: "ยังไม่เริ่ม" },
              { id: "In Progress", label: "กำลังทำ" },
              { id: "review", label: "รอตรวจ / แก้ไข" },
              { id: "Completed", label: "เสร็จแล้ว" },
            ].map((chip) => {
              const active = statusFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  onClick={() => setStatusFilter(chip.id as StatusFilterValue)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-slate-900 text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>

        <span className="text-xs font-medium text-slate-500">
          แสดง {filteredTasks.length} งาน
        </span>
      </div>

      {/* BOARD VIEW */}
      {view === "board" && (
        <div className="grid grid-cols-1 gap-4 overflow-x-auto pb-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {BOARD_COLUMNS.map((colStatus) => {
            const colTasks = filteredTasks.filter((t) => t.status === colStatus);
            const st = getStatusStyle(colStatus);
            return (
              <div
                key={colStatus}
                className="flex min-w-[250px] flex-col rounded-2xl border border-slate-200/80 bg-slate-100/60 p-3"
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${st.dot}`} />
                    <span className="text-xs font-extrabold tracking-wide text-slate-800">
                      {STATUS_LABEL_TH[colStatus]}
                    </span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-slate-600 shadow-xs">
                      {colTasks.length}
                    </span>
                  </div>
                </div>

                <div className="flex-1 space-y-3">
                  {colTasks.map((task) => {
                    const dept = departments.find((d) => d.id === task.departmentId);
                    const assignees = members.filter((m) =>
                      task.assigneeIds.includes(m.id)
                    );
                    const progress = calcTaskProgress(task.subtasks);
                    const doneSub = task.subtasks.filter((s) => s.done).length;

                    return (
                      <div
                        key={task.id}
                        onClick={() => setSelectedTaskId(task.id)}
                        className="cursor-pointer rounded-xl border border-slate-200 bg-white p-3.5 shadow-card transition hover:border-blue-300 hover:shadow-md"
                      >
                        <div className="flex items-center justify-between gap-2">
                          {dept && (
                            <span
                              className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${dept.badgeBg} ${dept.badgeText}`}
                            >
                              {dept.shortName} · {dept.name}
                            </span>
                          )}
                          <span className="font-mono text-[10px] font-semibold text-slate-400">
                            {task.code}
                          </span>
                        </div>

                        <h3 className="mt-2 text-sm font-bold leading-snug text-slate-900">
                          {task.title}
                        </h3>

                        {/* Checklist Progress */}
                        <div className="mt-3">
                          <div className="mb-1 flex items-center justify-between text-[11px] text-slate-500">
                            <span>
                              {doneSub}/{task.subtasks.length}
                            </span>
                            <span className="font-bold text-slate-700">{progress}%</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full ${
                                progress === 100
                                  ? "bg-emerald-500"
                                  : progress >= 50
                                  ? "bg-blue-600"
                                  : "bg-amber-500"
                              }`}
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                        </div>

                        {/* Due + Priority */}
                        <div className="mt-3 flex items-center justify-between">
                          <span className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
                            <Flag className="h-3 w-3 text-slate-400" />
                            {formatThaiShortDate(task.dueDate)}
                          </span>
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${getPriorityStyle(
                              task.priority
                            )}`}
                          >
                            {task.priority}
                          </span>
                        </div>

                        {/* Footer */}
                        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                          <div className="flex -space-x-1.5">
                            {assignees.map((m) => (
                              <span
                                key={m.id}
                                title={m.name}
                                className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-[9px] font-bold text-white"
                                style={{ backgroundColor: m.avatarColor }}
                              >
                                {m.initials}
                              </span>
                            ))}
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-2 text-[11px] text-slate-400">
                              <span className="flex items-center gap-1">
                                <MessageSquare className="h-3 w-3" />
                                {task.comments.length}
                              </span>
                              <span className="flex items-center gap-1">
                                <Paperclip className="h-3 w-3" />
                                {task.attachmentCount}
                              </span>
                            </div>
                            {NEXT_STATUS_ACTION[task.status] && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateTaskStatus(
                                    task.id,
                                    NEXT_STATUS_ACTION[task.status]!.next
                                  );
                                }}
                                className="rounded-md bg-blue-50 px-2 py-1 text-[11px] font-semibold text-[#0D875A] transition hover:bg-[#109B68] hover:text-white"
                              >
                                {NEXT_STATUS_ACTION[task.status]!.label} →
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  <button
                    onClick={() => setCreateOpen(true)}
                    className="flex w-full items-center justify-center gap-1 rounded-xl border border-dashed border-slate-300 py-2 text-xs font-semibold text-slate-500 transition hover:border-blue-400 hover:bg-white hover:text-blue-600"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>เพิ่มงานด่วน</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* LIST VIEW */}
      {view === "list" && (
        <div className="space-y-2.5">
          {filteredTasks.map((task) => {
            const dept = departments.find((d) => d.id === task.departmentId);
            const st = getStatusStyle(task.status);
            const progress = calcTaskProgress(task.subtasks);
            return (
              <div
                key={task.id}
                onClick={() => setSelectedTaskId(task.id)}
                className="flex cursor-pointer flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card transition hover:border-blue-300 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-bold text-slate-400">
                    {task.code}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{task.title}</p>
                    <p className="text-xs text-slate-500">
                      {dept?.name} · {task.projectName} · ส่ง{" "}
                      {formatThaiShortDate(task.dueDate)}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="w-28">
                    <div className="mb-1 flex justify-between text-[10px] font-bold text-slate-600">
                      <span>คืบหน้า</span>
                      <span>{progress}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-blue-600"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${st.bg} ${st.text}`}
                  >
                    {STATUS_LABEL_TH[task.status]}
                  </span>
                  {NEXT_STATUS_ACTION[task.status] && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateTaskStatus(task.id, NEXT_STATUS_ACTION[task.status]!.next);
                      }}
                      className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#0D875A] transition hover:bg-[#109B68] hover:text-white"
                    >
                      {NEXT_STATUS_ACTION[task.status]!.label} →
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TABLE VIEW */}
      {view === "table" && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-card">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">รหัส</th>
                <th className="px-4 py-3">ชื่องาน</th>
                <th className="px-4 py-3">แผนก</th>
                <th className="px-4 py-3">ความคืบหน้า</th>
                <th className="px-4 py-3">กำหนดส่ง</th>
                <th className="px-4 py-3">สถานะ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTasks.map((task) => {
                const dept = departments.find((d) => d.id === task.departmentId);
                const progress = calcTaskProgress(task.subtasks);
                return (
                  <tr
                    key={task.id}
                    onClick={() => setSelectedTaskId(task.id)}
                    className="cursor-pointer hover:bg-slate-50"
                  >
                    <td className="px-4 py-3 font-mono font-bold text-slate-400">
                      {task.code}
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900">{task.title}</td>
                    <td className="px-4 py-3">{dept?.name}</td>
                    <td className="px-4 py-3 font-bold text-blue-700">{progress}%</td>
                    <td className="px-4 py-3">{formatThaiShortDate(task.dueDate)}</td>
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={task.status}
                        onChange={(e) =>
                          updateTaskStatus(task.id, e.target.value as TaskStatus)
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold"
                      >
                        {[...BOARD_COLUMNS, "On Hold"].map((s) => (
                          <option key={s} value={s}>
                            {STATUS_LABEL_TH[s as TaskStatus]} ({s})
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <TaskModal taskId={selectedTaskId} onClose={() => setSelectedTaskId(null)} />
      <CreateTaskModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(id) => setSelectedTaskId(id)}
      />
    </div>
  );
}

export default function TasksPage() {
  return (
    <Suspense fallback={<div className="p-6 text-xs text-slate-500">Loading Task Board...</div>}>
      <TaskBoardInner />
    </Suspense>
  );
}
