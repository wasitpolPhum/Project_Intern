"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Plus,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import {
  calcTaskProgress,
  formatThaiShortDate,
  getStatusStyle,
} from "@/lib/utils";
import { TaskModal } from "@/components/TaskModal";
import { CreateTaskModal } from "@/components/CreateTaskModal";
import { TaskStatus } from "@/types/workspace";

type DashboardTab = "overview" | "members" | "tasks" | "groups" | "announcements";

const NEXT_STATUS_ACTION: Record<
  TaskStatus,
  { label: string; next: TaskStatus } | null
> = {
  "To Do": { label: "เริ่มทำงาน", next: "In Progress" },
  "In Progress": { label: "ส่งตรวจงาน", next: "Pending Review" },
  "Revision Required": { label: "ส่งแก้แล้ว", next: "Pending Review" },
  "Pending Review": { label: "ปิดงานเสร็จ", next: "Completed" },
  "On Hold": { label: "กลับมาทำต่อ", next: "In Progress" },
  Completed: null,
};

export default function DashboardPage() {
  const {
    currentUser,
    tasks,
    departments,
    members,
    announcements,
    toggleAcknowledgeAnnouncement,
    updateTaskStatus,
  } = useWorkspace();

  const [tab, setTab] = useState<DashboardTab>("overview");
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const onlineMembers = useMemo(
    () => members.filter((m) => m.isOnline),
    [members]
  );

  const reviewCount = useMemo(
    () =>
      tasks.filter(
        (t) =>
          t.status === "Pending Review" || t.status === "Revision Required"
      ).length,
    [tasks]
  );

  const inProgressCount = useMemo(
    () => tasks.filter((t) => t.status === "In Progress").length,
    [tasks]
  );

  const completedCount = useMemo(
    () => tasks.filter((t) => t.status === "Completed").length,
    [tasks]
  );

  const myTasks = useMemo(
    () =>
      tasks.filter(
        (t) =>
          (t.assigneeIds.includes(currentUser.id) ||
            t.createdById === currentUser.id) &&
          t.status !== "Completed"
      ),
    [tasks, currentUser.id]
  );

  const urgentTasks = useMemo(
    () =>
      tasks.filter(
        (t) =>
          t.status !== "Completed" &&
          (t.status === "Pending Review" ||
            t.status === "Revision Required" ||
            t.priority === "High")
      ),
    [tasks]
  );

  const barBreakdown = useMemo(() => {
    const rows = departments.map((d) => ({
      id: d.id,
      label: d.name,
      count: tasks.filter((t) => t.departmentId === d.id).length,
      href: `/tasks?dept=${d.id}`,
    }));
    const personalCount = tasks.filter((t) => !t.departmentId).length;
    if (personalCount > 0 || rows.length === 0) {
      rows.push({
        id: "personal",
        label: "งานส่วนตัว",
        count: personalCount,
        href: "/tasks",
      });
    }
    return rows.sort((a, b) => b.count - a.count);
  }, [departments, tasks]);

  const maxBarCount = Math.max(
    1,
    ...barBreakdown.map((r) => r.count)
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Top Pill Navigation + Create CTA */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { id: "overview" as DashboardTab, label: "ภาพรวม" },
            {
              id: "members" as DashboardTab,
              label: `สมาชิก & ออนไลน์ (${onlineMembers.length})`,
            },
            {
              id: "tasks" as DashboardTab,
              label: `งานที่ต้องทำ (${myTasks.length})`,
            },
            {
              id: "groups" as DashboardTab,
              label: `กลุ่มงาน (${departments.length})`,
            },
            {
              id: "announcements" as DashboardTab,
              label: `ประกาศ (${announcements.length})`,
            },
          ].map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? "bg-[#1E3A8A] text-white shadow-sm"
                    : "bg-slate-200/70 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-full bg-[#1E3A8A] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-800 sm:self-auto sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          <span>สร้างงานใหม่</span>
        </button>
      </div>

      {/* TAB 1: OVERVIEW (Exact 5 Pastel Centered KPI Cards + 2 Clean Side-by-Side Panels) */}
      {tab === "overview" && (
        <div className="space-y-6">
          {/* 5 Clean Centered Stat Cards */}
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
            <button
              type="button"
              onClick={() => setTab("members")}
              className="flex flex-col items-center justify-center rounded-3xl border border-emerald-100 bg-[#E6F7F0] px-4 py-6 text-center shadow-card transition hover:shadow-md"
            >
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-600 ring-4 ring-emerald-200/80" />
                <span className="text-3xl font-bold text-slate-900">
                  {onlineMembers.length}
                </span>
              </div>
              <span className="mt-2 text-xs font-medium text-slate-600 sm:text-sm">
                ล็อกอินออนไลน์ตอนนี้
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTab("members")}
              className="flex flex-col items-center justify-center rounded-3xl border border-slate-200/80 bg-white px-4 py-6 text-center shadow-card transition hover:shadow-md"
            >
              <span className="text-3xl font-bold text-slate-900">
                {members.length}
              </span>
              <span className="mt-2 text-xs font-medium text-slate-500 sm:text-sm">
                สมาชิกทั้งหมด
              </span>
            </button>

            <Link
              href="/tasks?status=review"
              className="flex flex-col items-center justify-center rounded-3xl border border-amber-100 bg-[#FEF6DF] px-4 py-6 text-center shadow-card transition hover:shadow-md"
            >
              <span className="text-3xl font-bold text-slate-900">
                {reviewCount}
              </span>
              <span className="mt-2 text-xs font-medium text-slate-600 sm:text-sm">
                รอตรวจ / แก้ไข
              </span>
            </Link>

            <Link
              href="/tasks?status=In%20Progress"
              className="flex flex-col items-center justify-center rounded-3xl border border-blue-100 bg-[#EBF3FE] px-4 py-6 text-center shadow-card transition hover:shadow-md"
            >
              <span className="text-3xl font-bold text-slate-900">
                {inProgressCount}
              </span>
              <span className="mt-2 text-xs font-medium text-slate-600 sm:text-sm">
                กำลังดำเนินการ
              </span>
            </Link>

            <Link
              href="/tasks?status=Completed"
              className="col-span-2 flex flex-col items-center justify-center rounded-3xl border border-slate-200/80 bg-white px-4 py-6 text-center shadow-card transition hover:shadow-md sm:col-span-1"
            >
              <span className="text-2xl font-bold text-slate-900 sm:text-3xl">
                {completedCount} งาน
              </span>
              <span className="mt-2 text-xs font-medium text-slate-500 sm:text-sm">
                งานที่เสร็จสมบูรณ์แล้ว
              </span>
            </Link>
          </div>

          {/* 2 Clean Side-by-Side Cards */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Left Card: Task Distribution Horizontal Bars */}
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card sm:p-7">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">
                  ปริมาณงานแยกตามกลุ่ม
                </h2>
                <Link
                  href="/tasks"
                  className="text-xs font-semibold text-[#1E3A8A] hover:underline"
                >
                  ดูทั้งหมด →
                </Link>
              </div>

              {tasks.length === 0 ? (
                <div className="py-6">
                  <p className="text-sm text-slate-400">
                    ยังไม่มีงานในระบบ เริ่มสร้างงานแรกของคุณได้เลย
                  </p>
                  <button
                    type="button"
                    onClick={() => setCreateOpen(true)}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>สร้างงานแรก</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  {barBreakdown.map((row) => {
                    const widthPct =
                      row.count === 0
                        ? 0
                        : Math.max(12, Math.round((row.count / maxBarCount) * 100));
                    return (
                      <Link
                        key={row.id}
                        href={row.href}
                        className="group flex items-center gap-4"
                      >
                        <span className="w-32 shrink-0 truncate text-sm font-medium text-slate-700 group-hover:text-[#1E3A8A] sm:w-40">
                          {row.label}
                        </span>
                        <div className="h-3.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#1E3A8A] to-[#3B82F6] transition-all duration-300"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                        <span className="w-7 text-right text-sm font-bold text-slate-900">
                          {row.count}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Card: Urgent / Pending Review Tasks */}
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card sm:p-7">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">
                  งานเร่งด่วน &amp; รอตรวจ
                </h2>
                <Link
                  href="/tasks?status=review"
                  className="text-xs font-semibold text-[#1E3A8A] hover:underline"
                >
                  จัดการ →
                </Link>
              </div>

              {urgentTasks.length === 0 ? (
                <p className="text-sm text-slate-400">
                  งานทั้งหมดเป็นปกติ ไม่มีงานเร่งด่วนค้าง
                </p>
              ) : (
                <div className="space-y-3">
                  {urgentTasks.slice(0, 5).map((t) => {
                    const dept = departments.find((d) => d.id === t.departmentId);
                    const st = getStatusStyle(t.status);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedTaskId(t.id)}
                        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-3 text-left transition hover:border-blue-200 hover:bg-white"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-900">
                            {t.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {dept?.name ?? "งานส่วนตัว"} · ส่ง{" "}
                            {formatThaiShortDate(t.dueDate)}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${st.bg} ${st.text}`}
                        >
                          {t.status}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MEMBERS & ONLINE */}
      {tab === "members" && (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                สมาชิกในพื้นที่ทำงานของคุณ ({members.length})
              </h2>
              <p className="text-xs text-slate-500">
                แสดงรายชื่อสมาชิกที่อยู่ในกลุ่มงานเดียวกันกับคุณ
              </p>
            </div>
            <Link
              href="/departments"
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <span>จัดการกลุ่มและตำแหน่ง</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {members.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/70 p-4"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: m.avatarColor }}
                  >
                    {m.initials}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {m.name}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {m.title || m.role}
                    </p>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    m.isOnline
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      m.isOnline ? "bg-emerald-500" : "bg-slate-400"
                    }`}
                  />
                  {m.isOnline ? "ออนไลน์" : "ออฟไลน์"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: MY TASKS */}
      {tab === "tasks" && (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              งานที่ต้องทำของฉัน ({myTasks.length})
            </h2>
            <Link
              href="/tasks"
              className="text-xs font-semibold text-[#1E3A8A] hover:underline"
            >
              เปิดบอร์ดงานทั้งหมด →
            </Link>
          </div>

          {myTasks.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-400">
                ไม่มีงานค้างในขณะนี้
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {myTasks.map((t) => {
                const dept = departments.find((d) => d.id === t.departmentId);
                const progress = calcTaskProgress(t.subtasks);
                const st = getStatusStyle(t.status);
                const nextAction = NEXT_STATUS_ACTION[t.status];
                return (
                  <div
                    key={t.id}
                    onClick={() => setSelectedTaskId(t.id)}
                    className="flex cursor-pointer flex-col justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 transition hover:border-blue-200 hover:bg-white sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-400">
                          {t.code}
                        </span>
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                          {dept?.name ?? "งานส่วนตัว"}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.bg} ${st.text}`}
                        >
                          {t.status}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm font-bold text-slate-900">
                        {t.title}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-[#1E3A8A]">
                        {progress}%
                      </span>
                      {nextAction && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateTaskStatus(t.id, nextAction.next);
                          }}
                          className="rounded-full bg-[#1E3A8A]/10 px-3 py-1.5 text-xs font-semibold text-[#1E3A8A] transition hover:bg-[#1E3A8A] hover:text-white"
                        >
                          {nextAction.label} →
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: GROUPS */}
      {tab === "groups" && (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              กลุ่มงานของคุณ ({departments.length})
            </h2>
            <Link
              href="/departments"
              className="inline-flex items-center gap-1 rounded-full bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
            >
              <span>จัดการ / สร้างกลุ่ม</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {departments.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">
              ยังไม่ได้เข้าร่วมกลุ่มงานใด (คุณสามารถสร้างงานส่วนตัวหรือสร้างกลุ่มได้จากหน้ากลุ่มงาน)
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {departments.map((dept) => {
                const count = tasks.filter(
                  (t) => t.departmentId === dept.id
                ).length;
                return (
                  <Link
                    key={dept.id}
                    href="/departments"
                    className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 transition hover:border-blue-200 hover:bg-white"
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold text-white"
                        style={{ backgroundColor: dept.color || "#1E3A8A" }}
                      >
                        {dept.name.trim().slice(0, 1).toUpperCase()}
                      </span>
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                        {count} งาน
                      </span>
                    </div>
                    <p className="mt-3 text-base font-bold text-slate-900">
                      {dept.name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {dept.category || "กลุ่มงาน"}
                    </p>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: ANNOUNCEMENTS */}
      {tab === "announcements" && (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              ประกาศล่าสุด ({announcements.length})
            </h2>
            <Link
              href="/announcements"
              className="text-xs font-semibold text-[#1E3A8A] hover:underline"
            >
              หน้าประกาศทั้งหมด →
            </Link>
          </div>

          {announcements.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">
              ยังไม่มีประกาศในขณะนี้
            </p>
          ) : (
            <div className="space-y-3">
              {announcements.map((ann) => {
                const ack = ann.acknowledgedByIds.includes(currentUser.id);
                return (
                  <div
                    key={ann.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {ann.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-600">
                        {ann.content}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleAcknowledgeAnnouncement(ann.id)}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                        ack
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-[#1E3A8A] text-white hover:bg-blue-800"
                      }`}
                    >
                      {ack && <Check className="h-3.5 w-3.5" />}
                      <span>{ack ? "รับทราบแล้ว" : "กดรับทราบ"}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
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
