"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Layers,
  Megaphone,
  MessageSquare,
  Plus,
  Sparkles,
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

type DashboardTab = "all" | "my" | "review" | "members";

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
    activityLogs,
    toggleAcknowledgeAnnouncement,
    updateTaskStatus,
  } = useWorkspace();

  const [tab, setTab] = useState<DashboardTab>("all");
  const [groupFilter, setGroupFilter] = useState<string>("all");
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const scopedTasks = useMemo(
    () =>
      groupFilter === "all"
        ? tasks
        : tasks.filter((t) => t.departmentId === groupFilter),
    [tasks, groupFilter]
  );

  const onlineMembers = useMemo(
    () => members.filter((m) => m.isOnline),
    [members]
  );

  const inProgressCount = useMemo(
    () => scopedTasks.filter((t) => t.status === "In Progress").length,
    [scopedTasks]
  );

  const reviewCount = useMemo(
    () =>
      scopedTasks.filter(
        (t) =>
          t.status === "Pending Review" || t.status === "Revision Required"
      ).length,
    [scopedTasks]
  );

  const completedCount = useMemo(
    () => scopedTasks.filter((t) => t.status === "Completed").length,
    [scopedTasks]
  );

  const myTasks = useMemo(
    () =>
      scopedTasks.filter(
        (t) =>
          (t.assigneeIds.includes(currentUser.id) ||
            t.createdById === currentUser.id) &&
          t.status !== "Completed"
      ),
    [scopedTasks, currentUser.id]
  );

  const needsAttention = useMemo(
    () =>
      scopedTasks.filter(
        (t) =>
          t.status === "Pending Review" || t.status === "Revision Required"
      ),
    [scopedTasks]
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

  const maxBarCount = Math.max(1, ...barBreakdown.map((r) => r.count));
  const deptQuery = groupFilter !== "all" ? `dept=${groupFilter}` : "";

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Compact Header + Pill Navigation + Primary Actions */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-card sm:flex-row sm:items-center sm:px-6">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            สวัสดีคุณ {currentUser.name}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            ภาพรวมงาน แชททีม เอกสาร และความคืบหน้าของทุกกลุ่มงาน
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1E3A8A] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-800 sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            <span>สร้างงานใหม่</span>
          </button>
          <Link
            href="/tasks"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
          >
            <span>เปิดบอร์ดงาน</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Top View Pill Tabs + Group Filter Pills */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { id: "all" as DashboardTab, label: "ภาพรวมทั้งหมด" },
            {
              id: "my" as DashboardTab,
              label: `งานของฉัน (${myTasks.length})`,
            },
            {
              id: "review" as DashboardTab,
              label: `รอตรวจ / แก้ไข (${needsAttention.length})`,
            },
            {
              id: "members" as DashboardTab,
              label: `สมาชิก & ออนไลน์ (${onlineMembers.length})`,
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

        {departments.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setGroupFilter("all")}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                groupFilter === "all"
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              ทุกกลุ่ม ({tasks.length})
            </button>
            {departments.map((d) => {
              const count = tasks.filter((t) => t.departmentId === d.id).length;
              const active = groupFilter === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setGroupFilter(d.id)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-slate-900 text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {d.name} ({count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Start Actions when no tasks yet */}
      {tasks.length === 0 && (
        <div className="rounded-3xl border border-blue-200/80 bg-blue-50/50 p-5 sm:p-6">
          <h2 className="text-base font-bold text-slate-900">
            เริ่มต้นใช้งาน WORKSPACE ได้เลย
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            สร้างงานส่วนตัวได้ทันที หรือสร้าง/เข้าร่วมกลุ่มงานเพื่อทำงานร่วมกับทีม
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-blue-400 hover:shadow-sm"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <Plus className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-slate-900">สร้างงานใหม่ทันที</p>
                <p className="text-xs text-slate-500">งานส่วนตัวหรือในกลุ่ม</p>
              </div>
            </button>

            <Link
              href="/departments"
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-blue-400 hover:shadow-sm"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Layers className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-slate-900">สร้าง / เข้ากลุ่มงาน</p>
                <p className="text-xs text-slate-500">ใส่รหัสเชิญหรือตั้งทีมเอง</p>
              </div>
            </Link>

            <Link
              href="/tasks"
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-blue-400 hover:shadow-sm"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-slate-900">บอร์ดติดตามงาน</p>
                <p className="text-xs text-slate-500">ปรับสถานะใน 1 คลิก</p>
              </div>
            </Link>

            <Link
              href="/chat"
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-blue-400 hover:shadow-sm"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                <MessageSquare className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-slate-900">ห้องแชททีม &amp; งาน</p>
                <p className="text-xs text-slate-500">คุยแยกตามงานและกลุ่ม</p>
              </div>
            </Link>
          </div>
        </div>
      )}

      {/* 5 Centered Clean Pastel KPI Stat Cards */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
        <button
          type="button"
          onClick={() => setTab("members")}
          className="flex flex-col items-center justify-center rounded-3xl border border-emerald-100 bg-[#E6F7F0] px-4 py-5 text-center shadow-card transition hover:shadow-md"
        >
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600 ring-4 ring-emerald-200/80" />
            <span className="text-3xl font-bold text-slate-900">
              {onlineMembers.length}
            </span>
          </div>
          <span className="mt-1.5 text-xs font-medium text-slate-600 sm:text-sm">
            ออนไลน์ตอนนี้
          </span>
        </button>

        <Link
          href={deptQuery ? `/tasks?${deptQuery}` : "/tasks"}
          className="flex flex-col items-center justify-center rounded-3xl border border-slate-200/80 bg-white px-4 py-5 text-center shadow-card transition hover:shadow-md"
        >
          <span className="text-3xl font-bold text-slate-900">
            {scopedTasks.length}
          </span>
          <span className="mt-1.5 text-xs font-medium text-slate-500 sm:text-sm">
            งานทั้งหมด
          </span>
        </Link>

        <Link
          href={`/tasks?status=review${deptQuery ? `&${deptQuery}` : ""}`}
          className="flex flex-col items-center justify-center rounded-3xl border border-amber-100 bg-[#FEF6DF] px-4 py-5 text-center shadow-card transition hover:shadow-md"
        >
          <span className="text-3xl font-bold text-slate-900">
            {reviewCount}
          </span>
          <span className="mt-1.5 text-xs font-medium text-slate-600 sm:text-sm">
            รอตรวจ / แก้ไข
          </span>
        </Link>

        <Link
          href={`/tasks?status=In%20Progress${deptQuery ? `&${deptQuery}` : ""}`}
          className="flex flex-col items-center justify-center rounded-3xl border border-blue-100 bg-[#EBF3FE] px-4 py-5 text-center shadow-card transition hover:shadow-md"
        >
          <span className="text-3xl font-bold text-slate-900">
            {inProgressCount}
          </span>
          <span className="mt-1.5 text-xs font-medium text-slate-600 sm:text-sm">
            กำลังดำเนินการ
          </span>
        </Link>

        <Link
          href={`/tasks?status=Completed${deptQuery ? `&${deptQuery}` : ""}`}
          className="col-span-2 flex flex-col items-center justify-center rounded-3xl border border-slate-200/80 bg-white px-4 py-5 text-center shadow-card transition hover:shadow-md sm:col-span-1"
        >
          <span className="text-2xl font-bold text-slate-900 sm:text-3xl">
            {completedCount} งาน
          </span>
          <span className="mt-1.5 text-xs font-medium text-slate-500 sm:text-sm">
            เสร็จสมบูรณ์
          </span>
        </Link>
      </div>

      {/* TAB: OVERVIEW (Clean 2-Column Side-by-Side Structure + All Original Widgets) */}
      {tab === "all" && (
        <div className="space-y-6">
          {/* Row 1: Group Distribution Bars (Left) + Review/Urgent Queue (Right) */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Horizontal Bar Chart Card */}
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                  ความคืบหน้าและปริมาณงานแยกตามกลุ่ม
                </h2>
                <Link
                  href="/departments"
                  className="text-xs font-semibold text-[#1E3A8A] hover:underline"
                >
                  จัดการกลุ่ม →
                </Link>
              </div>

              {barBreakdown.length === 0 || tasks.length === 0 ? (
                <p className="text-sm text-slate-400">
                  ยังไม่มีข้อมูลงานในกลุ่ม
                </p>
              ) : (
                <div className="space-y-4">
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

            {/* Review & Revision Queue Card */}
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                  งานที่รอตรวจสอบ &amp; กำลังแก้ไข ({needsAttention.length})
                </h2>
                <Link
                  href="/tasks?status=review"
                  className="text-xs font-semibold text-[#1E3A8A] hover:underline"
                >
                  จัดการบนบอร์ด →
                </Link>
              </div>

              {needsAttention.length === 0 ? (
                <p className="text-sm text-slate-400">
                  งานทั้งหมดเป็นปกติ ยังไม่มีงานรอตรวจสอบหรือส่งกลับแก้ไข
                </p>
              ) : (
                <div className="space-y-3">
                  {needsAttention.slice(0, 4).map((t) => {
                    const st = getStatusStyle(t.status);
                    const latestSub = t.submissions[0];
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedTaskId(t.id)}
                        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-3 text-left transition hover:border-blue-200 hover:bg-white"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-slate-400">
                              {t.code}
                            </span>
                            <p className="truncate text-sm font-bold text-slate-900">
                              {t.title}
                            </p>
                          </div>
                          {latestSub && (
                            <p className="mt-0.5 text-xs text-slate-500">
                              ไฟล์ล่าสุด: V{latestSub.version} · {latestSub.fileName}
                              {latestSub.revisionItems.length > 0 &&
                                ` · แก้ไข ${
                                  latestSub.revisionItems.filter((r) => r.resolved)
                                    .length
                                }/${latestSub.revisionItems.length}`}
                            </p>
                          )}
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

          {/* Row 2: My Active Tasks (Left) + Announcements & Recent Activity (Right) */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* My Tasks with Inline Checklist % & 1-Click Progression */}
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                    งานที่เกี่ยวข้องกับฉัน ({myTasks.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    คลิกที่งานเพื่อติ๊ก Checklist ส่งงาน หรือเปลี่ยนสถานะได้ใน 1 คลิก
                  </p>
                </div>
                <Link
                  href="/my-tasks"
                  className="text-xs font-semibold text-[#1E3A8A] hover:underline"
                >
                  ดูทั้งหมด →
                </Link>
              </div>

              {myTasks.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 py-10 text-center">
                  <p className="text-sm text-slate-400">
                    ยังไม่มีงานค้างสำหรับบัญชีนี้
                  </p>
                  <button
                    type="button"
                    onClick={() => setCreateOpen(true)}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>สร้างงานใหม่</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {myTasks.slice(0, 5).map((t) => {
                    const dept = departments.find((d) => d.id === t.departmentId);
                    const progress = calcTaskProgress(t.subtasks);
                    const st = getStatusStyle(t.status);
                    const nextAction = NEXT_STATUS_ACTION[t.status];
                    return (
                      <div
                        key={t.id}
                        onClick={() => setSelectedTaskId(t.id)}
                        className="cursor-pointer rounded-2xl border border-slate-100 bg-slate-50/70 p-4 transition hover:border-blue-200 hover:bg-white"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-slate-400">
                              {t.code}
                            </span>
                            {dept && (
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${dept.badgeBg} ${dept.badgeText}`}
                              >
                                {dept.name}
                              </span>
                            )}
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getPriorityStyle(
                                t.priority
                              )}`}
                            >
                              {t.priority}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-semibold ${st.bg} ${st.text}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${st.dot}`}
                              />
                              {t.status}
                            </span>
                            {nextAction && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateTaskStatus(t.id, nextAction.next);
                                }}
                                className="rounded-full bg-[#1E3A8A]/10 px-3 py-1 text-xs font-semibold text-[#1E3A8A] transition hover:bg-[#1E3A8A] hover:text-white"
                              >
                                {nextAction.label} →
                              </button>
                            )}
                          </div>
                        </div>

                        <p className="mt-2 text-sm font-bold text-slate-900 sm:text-base">
                          {t.title}
                        </p>

                        <div className="mt-3 flex items-center justify-between gap-4">
                          <div className="flex-1">
                            <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
                              <span>
                                Checklist (
                                {t.subtasks.filter((s) => s.done).length}/
                                {t.subtasks.length})
                              </span>
                              <span className="font-bold text-[#1E3A8A]">
                                {progress}%
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                              <div
                                className={`h-full rounded-full ${
                                  progress === 100
                                    ? "bg-emerald-500"
                                    : "bg-blue-600"
                                }`}
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                          </div>
                          <span className="text-xs text-slate-500">
                            ส่ง {formatThaiShortDate(t.dueDate)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Column: Announcements + Recent Activity */}
            <div className="space-y-6">
              <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-card">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <Megaphone className="h-4 w-4 text-amber-500" />
                    <span>ประกาศล่าสุด</span>
                  </h2>
                  <Link
                    href="/announcements"
                    className="text-xs font-semibold text-[#1E3A8A] hover:underline"
                  >
                    ทั้งหมด
                  </Link>
                </div>
                {announcements.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-400">
                    ยังไม่มีประกาศในระบบ
                  </p>
                ) : (
                  <div className="space-y-3">
                    {announcements.slice(0, 2).map((ann) => {
                      const ack = ann.acknowledgedByIds.includes(currentUser.id);
                      return (
                        <div
                          key={ann.id}
                          className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5"
                        >
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-semibold text-[#1E3A8A]">
                              {ann.category}
                            </span>
                            <span className="text-slate-400">
                              {ann.createdAt}
                            </span>
                          </div>
                          <p className="mt-2 text-sm font-bold text-slate-900">
                            {ann.title}
                          </p>
                          <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                            {ann.content}
                          </p>
                          <div className="mt-2.5 flex items-center justify-between">
                            <span className="text-[11px] text-slate-500">
                              รับทราบ {ann.acknowledgedByIds.length}/
                              {members.length} คน
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleAcknowledgeAnnouncement(ann.id)}
                              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition ${
                                ack
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-[#1E3A8A] text-white hover:bg-blue-800"
                              }`}
                            >
                              {ack && <Check className="h-3 w-3" />}
                              <span>{ack ? "รับทราบแล้ว" : "กดรับทราบ"}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-card">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900">
                    กิจกรรมล่าสุด
                  </h2>
                  <Link
                    href="/ai"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A8A] hover:underline"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>ถาม AI</span>
                  </Link>
                </div>
                {activityLogs.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-400">
                    ยังไม่มีประวัติกิจกรรม
                  </p>
                ) : (
                  <div className="space-y-3">
                    {activityLogs.slice(0, 4).map((log) => {
                      const actor = members.find((m) => m.id === log.actorId);
                      return (
                        <div key={log.id} className="flex items-start gap-2.5">
                          <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-slate-800">
                              {actor?.name} · {log.action}
                            </p>
                            {log.detail && (
                              <p className="truncate text-[11px] text-slate-500">
                                {log.detail}
                              </p>
                            )}
                            <p className="text-[11px] text-slate-400">
                              {log.timestamp}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: MY TASKS FOCUSED */}
      {tab === "my" && (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card">
          <h2 className="mb-4 text-lg font-bold text-slate-900">
            งานที่เกี่ยวข้องกับฉัน ({myTasks.length})
          </h2>
          {myTasks.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">
              ไม่มีงานค้างในขณะนี้
            </p>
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
                    <div>
                      <div className="flex items-center gap-2">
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
                          className="rounded-full bg-[#1E3A8A]/10 px-3 py-1.5 text-xs font-semibold text-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white"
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

      {/* TAB: REVIEW FOCUSED */}
      {tab === "review" && (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card">
          <h2 className="mb-4 text-lg font-bold text-slate-900">
            งานที่รอตรวจสอบ &amp; กำลังแก้ไข ({needsAttention.length})
          </h2>
          {needsAttention.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">
              ไม่มีงานที่รอตรวจสอบหรือส่งกลับแก้ไข
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {needsAttention.map((t) => {
                const st = getStatusStyle(t.status);
                const latestSub = t.submissions[0];
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTaskId(t.id)}
                    className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 text-left transition hover:border-blue-200 hover:bg-white"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-slate-400">
                        {t.code}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.bg} ${st.text}`}
                      >
                        {t.status}
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-bold text-slate-900">
                      {t.title}
                    </p>
                    {latestSub && (
                      <p className="mt-1 text-xs text-slate-500">
                        ไฟล์ล่าสุด: V{latestSub.version} · {latestSub.fileName}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: MEMBERS & ONLINE */}
      {tab === "members" && (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              สมาชิก &amp; สถานะออนไลน์ ({members.length})
            </h2>
            <Link
              href="/departments"
              className="text-xs font-semibold text-[#1E3A8A] hover:underline"
            >
              จัดการกลุ่ม &amp; ตำแหน่ง →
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

      <TaskModal taskId={selectedTaskId} onClose={() => setSelectedTaskId(null)} />
      <CreateTaskModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(id) => setSelectedTaskId(id)}
      />
    </div>
  );
}
