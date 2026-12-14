"use client";

import React from "react";
import {
  AlertCircle,
  CheckCircle2,
  TrendingUp,
  Trophy,
  Users,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { calcTaskProgress } from "@/lib/utils";

export default function ReportsPage() {
  const { tasks, departments, members } = useWorkspace();

  const total = tasks.length || 1;
  const completed = tasks.filter((t) => t.status === "Completed").length;
  const completionRate = Math.round((completed / total) * 100);
  const avgChecklist = Math.round(
    tasks.reduce((acc, t) => acc + calcTaskProgress(t.subtasks), 0) / total
  );
  const pendingReview = tasks.filter(
    (t) => t.status === "Pending Review" || t.status === "Revision Required"
  ).length;

  const monthlySeries = [
    { month: "Jul", completed: 12, created: 15 },
    { month: "Aug", completed: 18, created: 20 },
    { month: "Sep", completed: 24, created: 26 },
    { month: "Oct", completed: 22, created: 25 },
    { month: "Nov", completed: 29, created: 31 },
    { month: "Dec", completed: completed + 28, created: tasks.length + 26 },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
          Workspace / Analytics & Reports
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
          รายงานประสิทธิภาพและภาพรวมองค์กร
        </h1>
        <p className="text-sm text-slate-500">
          ติดตามอัตราความสำเร็จของงาน ภาระงานรายบุคคล (Workload Overview) และความคืบหน้าแยกตามแผนก
        </p>
      </div>

      {/* Top 4 Pastel Stat Cards (TaskFlow Style) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-5">
          <p className="text-3xl font-extrabold text-slate-900">
            {avgChecklist}%
          </p>
          <p className="mt-1 text-xs font-semibold text-slate-600">
            Average Checklist Progress
          </p>
        </div>

        <div className="rounded-2xl border border-violet-100 bg-violet-50/70 p-5">
          <p className="text-3xl font-extrabold text-slate-900">
            {completionRate}%
          </p>
          <p className="mt-1 text-xs font-semibold text-slate-600">
            Task Completion Rate ({completed}/{tasks.length})
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-5">
          <p className="text-3xl font-extrabold text-slate-900">
            {tasks.length}
          </p>
          <p className="mt-1 text-xs font-semibold text-slate-600">
            Total Tracked Tasks
          </p>
        </div>

        <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-5">
          <p className="text-3xl font-extrabold text-slate-900">
            {pendingReview}
          </p>
          <p className="mt-1 text-xs font-semibold text-slate-600">
            Pending Review & Revisions
          </p>
        </div>
      </div>

      {/* Middle Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Monthly Progress SVG Bar/Line */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Monthly Progress (6 Months)
              </h2>
              <p className="text-xs text-slate-400">
                เปรียบเทียบจำนวนงานที่สร้างและงานที่ปิดสมบูรณ์
              </p>
            </div>
            <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700">
              Completed vs Created
            </span>
          </div>

          <div className="grid grid-cols-6 items-end gap-3 pt-4">
            {monthlySeries.map((m) => (
              <div key={m.month} className="flex flex-col items-center gap-2">
                <div className="flex h-36 w-full items-end justify-center gap-1.5">
                  <div
                    className="w-3.5 rounded-t-md bg-slate-200"
                    style={{ height: `${Math.min(100, m.created * 2.5)}%` }}
                    title={`Created: ${m.created}`}
                  />
                  <div
                    className="w-3.5 rounded-t-md bg-[#1E3A8A]"
                    style={{ height: `${Math.min(100, m.completed * 2.5)}%` }}
                    title={`Completed: ${m.completed}`}
                  />
                </div>
                <span className="text-[11px] font-semibold text-slate-500">
                  {m.month}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Tasks by Department */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <h2 className="text-sm font-extrabold text-slate-900">
            Tasks & Progress by Department
          </h2>
          <p className="mb-4 text-xs text-slate-400">
            ปริมาณงานและอัตราความคืบหน้าเฉลี่ยของแต่ละแผนก
          </p>

          <div className="space-y-4">
            {departments.map((d) => {
              const deptTasks = tasks.filter((t) => t.departmentId === d.id);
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
                <div key={d.id}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">{d.name}</span>
                    <span className="text-slate-500">
                      {deptTasks.length} งาน · เฉลี่ย {avg}%
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.max(8, avg)}%`,
                        backgroundColor: d.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Row: Workload Overview & Quick Insights */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card lg:col-span-2">
          <div className="mb-4 flex items-center gap-2">
            <Users className="h-4 w-4 text-blue-600" />
            <h2 className="text-sm font-extrabold text-slate-900">
              Workload Overview (ภาระงานรายบุคคล)
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {members.map((m) => {
              const activeCount = tasks.filter(
                (t) =>
                  t.assigneeIds.includes(m.id) && t.status !== "Completed"
              ).length;
              const loadPct = Math.min(100, activeCount * 30);
              return (
                <div
                  key={m.id}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white"
                        style={{ backgroundColor: m.avatarColor }}
                      >
                        {m.initials}
                      </span>
                      <div>
                        <p className="text-xs font-bold text-slate-900">
                          {m.name}
                        </p>
                        <p className="text-[10px] text-slate-500">{m.title}</p>
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        activeCount >= 3
                          ? "bg-rose-50 text-rose-700"
                          : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {activeCount} งานค้าง
                    </span>
                  </div>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full rounded-full ${
                        activeCount >= 3 ? "bg-rose-500" : "bg-blue-600"
                      }`}
                      style={{ width: `${Math.max(10, loadPct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick Insights */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <h2 className="mb-4 text-sm font-extrabold text-slate-900">
            Quick Insights
          </h2>
          <div className="space-y-3">
            <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
              <Trophy className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
              <div>
                <p className="text-xs font-bold text-slate-900">
                  Top Department: Operations
                </p>
                <p className="text-[11px] text-slate-500">
                  ส่งรายงานประจำเดือนครบตามกำหนดและจัดทำ SOP ครบถ้วน
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-amber-100 bg-amber-50/50 p-3">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="text-xs font-bold text-slate-900">
                  งานที่ต้องติดตามใกล้ชิด: {pendingReview} รายการ
                </p>
                <p className="text-[11px] text-slate-500">
                  มีงานรอตรวจและงานส่งกลับแก้ไข (Revision Required)
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50/50 p-3">
              <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <div>
                <p className="text-xs font-bold text-slate-900">
                  การสื่อสารรวมศูนย์ 100%
                </p>
                <p className="text-[11px] text-slate-500">
                  ลดการตั้งกลุ่มแชทแยกด้วย Task Discussions และ Global Search
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-700" />
              <div>
                <p className="text-xs font-bold text-slate-900">
                  Project Archive พร้อมใช้งาน
                </p>
                <p className="text-[11px] text-slate-500">
                  สมาชิกใหม่ค้นหาประวัติโครงการเก่าได้ทันที
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
