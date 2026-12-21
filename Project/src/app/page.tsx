"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  FolderOpen,
  Layers,
  Megaphone,
  MessageSquare,
  Plus,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import {
  calcTaskProgress,
  formatThaiShortDate,
  getPriorityStyle,
  getStatusStyle,
} from "@/lib/utils";
import { TaskStatus } from "@/types/workspace";
import { TaskModal } from "@/components/TaskModal";
import { CreateTaskModal } from "@/components/CreateTaskModal";

const NEXT_STATUS_ACTION: Record<TaskStatus, { label: string; next: TaskStatus } | null> = {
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

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [groupFilter, setGroupFilter] = useState<string>("all");

  const scopedTasks =
    groupFilter === "all"
      ? tasks
      : tasks.filter((t) => t.departmentId === groupFilter);

  const totalTasks = scopedTasks.length;
  const inProgressCount = scopedTasks.filter((t) => t.status === "In Progress").length;
  const reviewCount = scopedTasks.filter(
    (t) => t.status === "Pending Review" || t.status === "Revision Required"
  ).length;
  const completedCount = scopedTasks.filter((t) => t.status === "Completed").length;

  const myTasks = scopedTasks.filter(
    (t) => t.assigneeIds.includes(currentUser.id) && t.status !== "Completed"
  );

  const needsAttention = scopedTasks.filter(
    (t) => t.status === "Pending Review" || t.status === "Revision Required"
  );

  const deptQuery = groupFilter !== "all" ? `dept=${groupFilter}` : "";

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            ภาพรวมพื้นที่ทำงาน
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            สวัสดีคุณ {currentUser.name}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            ติดตามงาน แชททีม เอกสาร และความคืบหน้าของทุกกลุ่มงาน (มหาลัย / บริษัท / ส่วนตัว) ได้ในหน้าเดียว
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => setCreateOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-[#1E3A8A] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800"
          >
            <Plus className="h-4 w-4" />
            <span>สร้างงานใหม่</span>
          </button>
          <Link
            href="/tasks"
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <span>เปิดบอร์ดงาน</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Quick Group Switcher */}
      {departments.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setGroupFilter("all")}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              groupFilter === "all"
                ? "bg-[#1E3A8A] text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            ทุกกลุ่มงาน ({tasks.length})
          </button>
          {departments.map((d) => {
            const count = tasks.filter((t) => t.departmentId === d.id).length;
            const active = groupFilter === d.id;
            return (
              <button
                key={d.id}
                onClick={() => setGroupFilter(d.id)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-[#1E3A8A] text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {d.name} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Quick Start Actions when empty */}
      {tasks.length === 0 && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-5 sm:p-6">
          <h2 className="text-base font-bold text-slate-900">
            เริ่มต้นใช้งาน WORKSPACE ได้เลย
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            สร้างงานส่วนตัวได้ทันทีโดยไม่ต้องรอเข้ากลุ่ม หรือสร้าง/เข้าร่วมกลุ่มงานเมื่อพร้อมทำงานร่วมกับทีม
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <button
              onClick={() => setCreateOpen(true)}
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-blue-400 hover:shadow-sm"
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
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-blue-400 hover:shadow-sm"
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
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-blue-400 hover:shadow-sm"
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
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-blue-400 hover:shadow-sm"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                <MessageSquare className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-slate-900">ห้องแชททีม & งาน</p>
                <p className="text-xs text-slate-500">คุยแยกตามงานและกลุ่ม</p>
              </div>
            </Link>
          </div>
        </div>
      )}

      {/* 4 Clickable KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Link
          href={deptQuery ? `/tasks?${deptQuery}` : "/tasks"}
          className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-card transition hover:border-blue-300 hover:shadow-md sm:p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-600">งานทั้งหมด</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700 sm:h-10 sm:w-10">
              <Layers className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-2.5 text-3xl font-bold text-slate-900">{totalTasks}</p>
          <p className="mt-1 flex items-center justify-between text-xs text-slate-500">
            <span>ครอบคลุม {departments.length} กลุ่มงาน</span>
            <span className="font-semibold text-blue-600 opacity-0 transition group-hover:opacity-100">
              ดูงาน →
            </span>
          </p>
        </Link>

        <Link
          href={`/tasks?status=In%20Progress${deptQuery ? `&${deptQuery}` : ""}`}
          className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-card transition hover:border-blue-300 hover:shadow-md sm:p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-600">กำลังดำเนินการ</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 sm:h-10 sm:w-10">
              <TrendingUp className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-2.5 text-3xl font-bold text-blue-700">{inProgressCount}</p>
          <p className="mt-1 flex items-center justify-between text-xs text-slate-500">
            <span>กำลังอัปเดตความคืบหน้า</span>
            <span className="font-semibold text-blue-600 opacity-0 transition group-hover:opacity-100">
              กรองดู →
            </span>
          </p>
        </Link>

        <Link
          href={`/tasks?status=review${deptQuery ? `&${deptQuery}` : ""}`}
          className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-card transition hover:border-amber-300 hover:shadow-md sm:p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-600">รอตรวจ / แก้ไข</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 sm:h-10 sm:w-10">
              <AlertTriangle className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-2.5 text-3xl font-bold text-amber-600">{reviewCount}</p>
          <p className="mt-1 flex items-center justify-between text-xs text-slate-500">
            <span>รอผู้สั่งงานตรวจสอบ</span>
            <span className="font-semibold text-amber-700 opacity-0 transition group-hover:opacity-100">
              ตรวจงาน →
            </span>
          </p>
        </Link>

        <Link
          href={`/tasks?status=Completed${deptQuery ? `&${deptQuery}` : ""}`}
          className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-card transition hover:border-emerald-300 hover:shadow-md sm:p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-600">เสร็จสมบูรณ์</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 sm:h-10 sm:w-10">
              <CheckCircle2 className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-2.5 text-3xl font-bold text-emerald-600">{completedCount}</p>
          <p className="mt-1 flex items-center justify-between text-xs text-slate-500">
            <span>อนุมัติปิดงานแล้ว</span>
            <span className="font-semibold text-emerald-700 opacity-0 transition group-hover:opacity-100">
              ดูประวัติ →
            </span>
          </p>
        </Link>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 columns: My Tasks & Attention */}
        <div className="space-y-6 lg:col-span-2">
          {/* My Active Tasks */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  งานที่เกี่ยวข้องกับฉัน ({myTasks.length})
                </h2>
                <p className="text-xs text-slate-500">
                  คลิกที่งานเพื่อติ๊ก Checklist ส่งงาน หรือตอบความคิดเห็น
                </p>
              </div>
              <Link
                href="/my-tasks"
                className="text-sm font-semibold text-blue-600 hover:underline"
              >
                ดูทั้งหมด
              </Link>
            </div>

            {myTasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-10 text-center">
                <p className="text-sm font-medium text-slate-500">
                  ยังไม่มีงานค้างสำหรับบัญชีนี้
                </p>
                <button
                  onClick={() => setCreateOpen(true)}
                  className="mt-3 flex items-center gap-1.5 rounded-xl bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>สร้างงานใหม่</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {myTasks.slice(0, 4).map((t) => {
                  const dept = departments.find((d) => d.id === t.departmentId);
                  const progress = calcTaskProgress(t.subtasks);
                  const st = getStatusStyle(t.status);
                  const nextAction = NEXT_STATUS_ACTION[t.status];
                  return (
                    <div
                      key={t.id}
                      onClick={() => setSelectedTaskId(t.id)}
                      className="block w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50/50 p-4 text-left transition hover:border-blue-300 hover:bg-white hover:shadow-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-slate-500">
                            {t.code}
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
                              t.priority
                            )}`}
                          >
                            {t.priority}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-semibold ${st.bg} ${st.text}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                            {t.status}
                          </span>
                          {nextAction && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                updateTaskStatus(t.id, nextAction.next);
                              }}
                              className="rounded-lg bg-[#1E3A8A]/10 px-2.5 py-1 text-xs font-semibold text-[#1E3A8A] transition hover:bg-[#1E3A8A] hover:text-white"
                            >
                              {nextAction.label} →
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="mt-2.5 text-base font-bold text-slate-900">
                        {t.title}
                      </p>

                      <div className="mt-3 flex items-center justify-between gap-4">
                        <div className="flex-1">
                          <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
                            <span>
                              ความคืบหน้า ({t.subtasks.filter((s) => s.done).length}/
                              {t.subtasks.length})
                            </span>
                            <span className="font-bold text-[#1E3A8A]">
                              {progress}%
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                            <div
                              className={`h-full rounded-full ${
                                progress === 100 ? "bg-emerald-500" : "bg-blue-600"
                              }`}
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                        </div>
                        <span className="text-xs font-medium text-slate-500">
                          กำหนดส่ง {formatThaiShortDate(t.dueDate)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Review & Revision Queue */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                งานที่รอตรวจสอบ & กำลังแก้ไข ({needsAttention.length})
              </h2>
              <Link
                href="/tasks"
                className="text-sm font-semibold text-blue-600 hover:underline"
              >
                จัดการบนบอร์ดงาน
              </Link>
            </div>
            {needsAttention.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-400">
                ยังไม่มีงานที่รอตรวจสอบหรือส่งกลับแก้ไข
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {needsAttention.map((t) => {
                  const st = getStatusStyle(t.status);
                  const latestSub = t.submissions[0];
                  return (
                    <button
                      key={t.id}
                      onClick={() => setSelectedTaskId(t.id)}
                      className="rounded-xl border border-slate-200 p-4 text-left transition hover:border-blue-300 hover:shadow-sm"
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
                        <p className="mt-1.5 text-xs text-slate-500">
                          ไฟล์ล่าสุด: V{latestSub.version} · {latestSub.fileName}
                        </p>
                      )}
                      {latestSub && latestSub.revisionItems.length > 0 && (
                        <p className="mt-1 text-xs font-semibold text-rose-600">
                          รายการแก้ไข:{" "}
                          {latestSub.revisionItems.filter((r) => r.resolved).length}/
                          {latestSub.revisionItems.length} เสร็จแล้ว
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Announcements, Dept Progress, Activity */}
        <div className="space-y-6">
          {/* Announcements */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Megaphone className="h-4 w-4 text-amber-500" />
                ประกาศล่าสุด
              </h2>
              <Link
                href="/announcements"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                ทั้งหมด
              </Link>
            </div>
            <div className="space-y-3">
              {announcements.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-sm text-slate-400">
                  ยังไม่มีประกาศในองค์กร
                </p>
              ) : (
                announcements.slice(0, 2).map((ann) => {
                  const ack = ann.acknowledgedByIds.includes(currentUser.id);
                  return (
                    <div
                      key={ann.id}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                          {ann.category}
                        </span>
                        <span className="text-xs text-slate-400">
                          {ann.createdAt}
                        </span>
                      </div>
                      <p className="mt-2 text-sm font-bold text-slate-900">
                        {ann.title}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                        {ann.content}
                      </p>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-xs text-slate-500">
                          รับทราบ {ann.acknowledgedByIds.length}/{members.length} คน
                        </span>
                        <button
                          onClick={() => toggleAcknowledgeAnnouncement(ann.id)}
                          className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                            ack
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-[#1E3A8A] text-white hover:bg-blue-800"
                          }`}
                        >
                          {ack && <Check className="h-3.5 w-3.5" />}
                          <span>{ack ? "รับทราบแล้ว" : "กดรับทราบ"}</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Department Overview */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                ความคืบหน้าแต่ละกลุ่มงาน
              </h2>
              <Link
                href="/departments"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                จัดการกลุ่มงาน
              </Link>
            </div>
            <div className="space-y-3.5">
              {departments.map((dept) => {
                const deptTasks = tasks.filter((t) => t.departmentId === dept.id);
                const avg =
                  deptTasks.length === 0
                    ? 0
                    : Math.round(
                        deptTasks.reduce(
                          (acc, t) =>
                            acc +
                            (t.status === "Completed"
                              ? 100
                              : calcTaskProgress(t.subtasks)),
                          0
                        ) / deptTasks.length
                      );
                return (
                  <div key={dept.id}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700">
                        {dept.name} ({deptTasks.length} งาน)
                      </span>
                      <span className="font-bold text-slate-900">{avg}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${avg}%`, backgroundColor: dept.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                กิจกรรมล่าสุด
              </h2>
              <Link
                href="/ai"
                className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>ถาม AI</span>
              </Link>
            </div>
            <div className="space-y-3">
              {activityLogs.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-sm text-slate-400">
                  ยังไม่มีประวัติกิจกรรมในระบบ
                </p>
              ) : (
                activityLogs.slice(0, 5).map((log) => {
                  const actor = members.find((m) => m.id === log.actorId);
                  return (
                    <div key={log.id} className="flex items-start gap-2.5">
                      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-slate-800">
                          {actor?.name} · {log.action}
                        </p>
                        {log.detail && (
                          <p className="truncate text-xs text-slate-500">
                            {log.detail}
                          </p>
                        )}
                        <p className="text-xs text-slate-400">{log.timestamp}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      <TaskModal taskId={selectedTaskId} onClose={() => setSelectedTaskId(null)} />
      <CreateTaskModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(id) => setSelectedTaskId(id)}
      />
    </div>
  );
}
