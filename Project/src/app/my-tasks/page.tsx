"use client";

import React, { useState } from "react";
import {
  CheckSquare,
  Plus,
  Square,
  Star,
  Sun,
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

export default function MyTasksPage() {
  const { currentUser, tasks, departments, toggleSubtask, toggleMyDay } =
    useWorkspace();
  const [tab, setTab] = useState<"myday" | "assigned" | "created">("assigned");
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const filtered = tasks.filter((t) => {
    if (tab === "myday") return t.isMyDay && t.status !== "Completed";
    if (tab === "assigned") return t.assigneeIds.includes(currentUser.id);
    return t.createdById === currentUser.id;
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            งานของฉัน
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            รายการงานของ {currentUser.name}
          </h1>
          <p className="text-sm text-slate-500">
            ติ๊ก Checklist เพื่ออัปเดตเปอร์เซ็นต์ความคืบหน้าได้ทันทีจากหน้านี้
          </p>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="flex items-center gap-2 self-start rounded-xl bg-[#109B68] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#0D875A]"
        >
          <Plus className="h-4 w-4" />
          <span>สร้างงานใหม่</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          {
            id: "assigned",
            label: `งานที่ได้รับมอบหมาย (${
              tasks.filter((t) => t.assigneeIds.includes(currentUser.id)).length
            })`,
            icon: CheckSquare,
          },
          {
            id: "myday",
            label: `โฟกัสวันนี้ (${
              tasks.filter((t) => t.isMyDay && t.status !== "Completed").length
            })`,
            icon: Sun,
          },
          {
            id: "created",
            label: `งานที่ฉันสั่ง (${
              tasks.filter((t) => t.createdById === currentUser.id).length
            })`,
            icon: Star,
          },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id as typeof tab)}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                active
                  ? "bg-[#109B68] text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Task List with Inline Interactive Checklist */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white py-14 text-center">
          <p className="text-base font-bold text-slate-700">
            ยังไม่มีงานในหมวดนี้
          </p>
          <p className="mt-1 text-sm text-slate-500">
            กดปุ่มด้านล่างเพื่อสร้างงานใหม่และแบ่ง Checklist ย่อย
          </p>
          <button
            onClick={() => setCreateOpen(true)}
            className="mt-4 flex items-center gap-2 rounded-xl bg-[#109B68] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0D875A]"
          >
            <Plus className="h-4 w-4" />
            <span>สร้างงานแรก</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((task) => {
            const dept = departments.find((d) => d.id === task.departmentId);
            const progress = calcTaskProgress(task.subtasks);
            const st = getStatusStyle(task.status);

            return (
              <div
                key={task.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-card"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-400">
                        {task.code}
                      </span>
                      {dept && (
                        <span
                          className={`rounded-md px-2.5 py-0.5 text-xs font-semibold ${dept.badgeBg} ${dept.badgeText}`}
                        >
                          {dept.name}
                        </span>
                      )}
                      <span
                        className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${getPriorityStyle(
                          task.priority
                        )}`}
                      >
                        {task.priority}
                      </span>
                    </div>

                    <button
                      onClick={() => toggleMyDay(task.id)}
                      title="ปักหมุดเข้า My Day"
                      className={`rounded-lg p-1.5 transition ${
                        task.isMyDay
                          ? "bg-amber-50 text-amber-500"
                          : "text-slate-300 hover:bg-slate-100 hover:text-slate-500"
                      }`}
                    >
                      <Sun className="h-4 w-4" />
                    </button>
                  </div>

                  <button
                    onClick={() => setSelectedTaskId(task.id)}
                    className="mt-2.5 block text-left text-base font-bold text-slate-900 hover:text-blue-700"
                  >
                    {task.title}
                  </button>

                  {/* Progress Bar */}
                  <div className="mt-3">
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-500">
                        {task.subtasks.filter((s) => s.done).length}/
                        {task.subtasks.length} รายการเสร็จแล้ว
                      </span>
                      <span className="font-bold text-[#0D875A]">{progress}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          progress === 100 ? "bg-emerald-500" : "bg-blue-600"
                        }`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>

                  {/* Inline Checklist */}
                  <div className="mt-4 space-y-2">
                    {task.subtasks.map((sub) => (
                      <button
                        key={sub.id}
                        onClick={() => toggleSubtask(task.id, sub.id)}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition ${
                          sub.done
                            ? "bg-emerald-50/50 text-slate-400 line-through"
                            : "bg-slate-50 text-slate-700 hover:bg-blue-50/50"
                        }`}
                      >
                        {sub.done ? (
                          <CheckSquare className="h-4 w-4 shrink-0 text-emerald-600" />
                        ) : (
                          <Square className="h-4 w-4 shrink-0 text-slate-400" />
                        )}
                        <span>{sub.title}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <span
                    className={`rounded-full px-3 py-1 font-semibold ${st.bg} ${st.text}`}
                  >
                    {task.status}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="text-slate-500">
                      กำหนดส่ง {formatThaiShortDate(task.dueDate)}
                    </span>
                    <button
                      onClick={() => setSelectedTaskId(task.id)}
                      className="font-bold text-blue-600 hover:underline"
                    >
                      รายละเอียด / ส่งงาน
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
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
