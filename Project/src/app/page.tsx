"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
  Megaphone,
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
import { TaskModal } from "@/components/TaskModal";

export default function DashboardPage() {
  const {
    currentUser,
    tasks,
    departments,
    members,
    announcements,
    activityLogs,
    toggleAcknowledgeAnnouncement,
  } = useWorkspace();

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const totalTasks = tasks.length;
  const inProgressCount = tasks.filter((t) => t.status === "In Progress").length;
  const reviewCount = tasks.filter(
    (t) => t.status === "Pending Review" || t.status === "Revision Required"
  ).length;
  const completedCount = tasks.filter((t) => t.status === "Completed").length;

  const myTasks = tasks.filter(
    (t) => t.assigneeIds.includes(currentUser.id) && t.status !== "Completed"
  );

  const needsAttention = tasks.filter(
    (t) => t.status === "Pending Review" || t.status === "Revision Required"
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            Workspace / ภาพรวมองค์กร
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
            สวัสดีคุณ {currentUser.name} 👋
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            One Team. One Workspace. Everything Connected — ภาพรวมงาน แผนก และความคืบหน้าล่าสุดวันนี้
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/ai"
            className="flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
          >
            <Sparkles className="h-4 w-4" />
            <span>ให้ AI สรุปงานวันนี้</span>
          </Link>
          <Link
            href="/tasks"
            className="flex items-center gap-2 rounded-xl bg-[#1E3A8A] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-800"
          >
            <span>เปิด Task Board</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">งานทั้งหมดในระบบ</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <Layers className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">{totalTasks}</p>
          <p className="mt-1 text-xs text-slate-400">เชื่อมโยงครบทั้ง 5 แผนก</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">กำลังดำเนินการ</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-blue-700">{inProgressCount}</p>
          <p className="mt-1 text-xs text-slate-400">กำลังอัปเดต Checklist</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">รอตรวจ / ส่งแก้</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <AlertTriangle className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-amber-600">{reviewCount}</p>
          <p className="mt-1 text-xs text-slate-400">รอผู้สั่งงานอนุมัติหรือแก้</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">เสร็จสมบูรณ์แล้ว</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-emerald-600">{completedCount}</p>
          <p className="mt-1 text-xs text-slate-400">อนุมัติและเก็บประวัติแล้ว</p>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 columns: My Tasks & Attention */}
        <div className="space-y-6 lg:col-span-2">
          {/* My Active Tasks */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  งานที่เกี่ยวข้องกับฉัน ({myTasks.length})
                </h2>
                <p className="text-xs text-slate-500">
                  กดที่การ์ดงานเพื่อติ๊ก Checklist ส่งงาน หรือตอบคอมเมนต์
                </p>
              </div>
              <Link
                href="/my-tasks"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                ดูทั้งหมด →
              </Link>
            </div>

            {myTasks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500">
                ไม่มีงานค้างสำหรับบัญชีนี้ 🎉
              </div>
            ) : (
              <div className="space-y-3">
                {myTasks.slice(0, 4).map((t) => {
                  const dept = departments.find((d) => d.id === t.departmentId);
                  const progress = calcTaskProgress(t.subtasks);
                  const st = getStatusStyle(t.status);
                  return (
                    <button
                      key={t.id}
                      onClick={() => setSelectedTaskId(t.id)}
                      className="block w-full rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 text-left transition hover:border-blue-300 hover:bg-white hover:shadow-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-bold text-slate-400">
                            {t.code}
                          </span>
                          {dept && (
                            <span
                              className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${dept.badgeBg} ${dept.badgeText}`}
                            >
                              {dept.name}
                            </span>
                          )}
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${getPriorityStyle(
                              t.priority
                            )}`}
                          >
                            {t.priority}
                          </span>
                        </div>
                        <span
                          className={`flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${st.bg} ${st.text}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                          {t.status}
                        </span>
                      </div>

                      <p className="mt-2 text-sm font-bold text-slate-900">{t.title}</p>

                      <div className="mt-3 flex items-center justify-between gap-4">
                        <div className="flex-1">
                          <div className="mb-1 flex items-center justify-between text-[11px] text-slate-500">
                            <span>
                              Checklist ({t.subtasks.filter((s) => s.done).length}/
                              {t.subtasks.length})
                            </span>
                            <span className="font-bold text-[#1E3A8A]">
                              {progress}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                            <div
                              className={`h-full rounded-full ${
                                progress === 100 ? "bg-emerald-500" : "bg-blue-600"
                              }`}
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                        </div>
                        <span className="text-xs font-medium text-slate-500">
                          ส่ง {formatThaiShortDate(t.dueDate)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Review & Revision Queue */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                งานที่รอตรวจสอบ & กำลังแก้ไข ({needsAttention.length})
              </h2>
              <Link
                href="/tasks"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                จัดการบน Task Board →
              </Link>
            </div>
            {needsAttention.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400">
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
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${st.bg} ${st.text}`}
                      >
                        {t.status}
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-bold text-slate-900">{t.title}</p>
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
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Megaphone className="h-4 w-4 text-amber-500" />
                ประกาศล่าสุด (Pinned)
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
                <p className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-400">
                  ยังไม่มีประกาศในองค์กร
                </p>
              ) : (
                announcements.slice(0, 2).map((ann) => {
                const ack = ann.acknowledgedByIds.includes(currentUser.id);
                return (
                  <div
                    key={ann.id}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                        {ann.category}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {ann.createdAt}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-bold text-slate-900">
                      {ann.title}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                      {ann.content}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between">
                      <span className="text-[11px] text-slate-500">
                        รับทราบแล้ว {ann.acknowledgedByIds.length}/{members.length} คน
                      </span>
                      <button
                        onClick={() => toggleAcknowledgeAnnouncement(ann.id)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                          ack
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-[#1E3A8A] text-white hover:bg-blue-800"
                        }`}
                      >
                        {ack ? "✓ รับทราบแล้ว" : "กดรับทราบ"}
                      </button>
                    </div>
                  </div>
                );
              }))}
            </div>
          </div>

          {/* Department Overview */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">ความคืบหน้าแต่ละแผนก</h2>
              <Link
                href="/departments"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                ดูแผนก
              </Link>
            </div>
            <div className="space-y-3">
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
            <h2 className="mb-3 text-sm font-bold text-slate-900">
              กิจกรรมล่าสุด (Organization History)
            </h2>
            <div className="space-y-3">
              {activityLogs.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-400">
                  ยังไม่มีประวัติกิจกรรมในระบบ
                </p>
              ) : (
                activityLogs.slice(0, 5).map((log) => {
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
                        <p className="text-[10px] text-slate-400">{log.timestamp}</p>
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
    </div>
  );
}
