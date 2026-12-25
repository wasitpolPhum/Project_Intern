"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertOctagon,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  FolderOpen,
  Megaphone,
  MessageSquare,
  Plus,
  Sparkles,
  Users,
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
import { Task } from "@/types/workspace";

type FocusTab = "today" | "waiting" | "blocked" | "continue";

const THAI_MONTHS = [
  "ม.ค.",
  "ก.พ.",
  "มี.ค.",
  "เม.ย.",
  "พ.ค.",
  "มิ.ย.",
  "ก.ค.",
  "ส.ค.",
  "ก.ย.",
  "ต.ค.",
  "พ.ย.",
  "ธ.ค.",
];

function parseDateBox(isoDate: string): { month: string; day: string } {
  if (!isoDate) return { month: "—", day: "—" };
  const parts = isoDate.split("-");
  if (parts.length !== 3) return { month: "กำหนด", day: isoDate.slice(0, 2) };
  const m = parseInt(parts[1], 10) - 1;
  return { month: THAI_MONTHS[m] ?? parts[1], day: String(parseInt(parts[2], 10)) };
}

function getFileBadge(fileType: string): { bg: string; label: string } {
  switch (fileType) {
    case "pdf":
      return { bg: "bg-rose-500", label: "PDF" };
    case "xlsx":
      return { bg: "bg-emerald-600", label: "XLS" };
    case "docx":
      return { bg: "bg-blue-600", label: "DOC" };
    case "pptx":
      return { bg: "bg-amber-500", label: "PPT" };
    case "fig":
      return { bg: "bg-violet-600", label: "FIG" };
    default:
      return { bg: "bg-slate-600", label: "FILE" };
  }
}

export default function DashboardPage() {
  const {
    currentUser,
    tasks,
    departments,
    members,
    files,
    knowledgeDocs,
    announcements,
    calendarEvents,
    activityLogs,
    toggleAcknowledgeAnnouncement,
  } = useWorkspace();

  const [focusTab, setFocusTab] = useState<FocusTab>("today");
  const [groupFilter, setGroupFilter] = useState<string>("all");
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const scopedTasks = useMemo(
    () =>
      groupFilter === "all"
        ? tasks
        : tasks.filter((t) => t.departmentId === groupFilter),
    [tasks, groupFilter]
  );

  const todayTasks = useMemo(
    () =>
      scopedTasks.filter(
        (t) =>
          t.status !== "Completed" &&
          (t.dueDate === todayStr ||
            t.isMyDay ||
            t.assigneeIds.includes(currentUser.id))
      ),
    [scopedTasks, todayStr, currentUser.id]
  );

  const waitingForMe = useMemo(
    () =>
      scopedTasks.filter(
        (t) =>
          (t.status === "Pending Review" || t.status === "Revision Required") &&
          (t.reviewerId === currentUser.id ||
            t.createdById === currentUser.id ||
            currentUser.role === "Admin" ||
            currentUser.role === "Manager" ||
            currentUser.role === "Department Head")
      ),
    [scopedTasks, currentUser]
  );

  const blockedTasks = useMemo(
    () => scopedTasks.filter((t) => t.status === "Blocked"),
    [scopedTasks]
  );

  const continueWorking = useMemo(
    () =>
      scopedTasks.filter(
        (t) => t.status === "In Progress" || t.status === "To Do"
      ),
    [scopedTasks]
  );

  const completedCount = scopedTasks.filter((t) => t.status === "Completed").length;

  const upcomingDeadlines = useMemo(() => {
    const taskItems = scopedTasks
      .filter((t) => t.status !== "Completed" && t.dueDate)
      .map((t) => ({
        id: `d-${t.id}`,
        title: t.title,
        date: t.dueDate,
        meta: `${t.code} · ${
          departments.find((d) => d.id === t.departmentId)?.shortName || "ทั่วไป"
        }`,
        taskId: t.id,
        kind: t.status === "Blocked" ? ("blocked" as const) : ("deadline" as const),
      }));
    const eventItems = calendarEvents
      .filter((e) => !e.taskId)
      .map((e) => ({
        id: e.id,
        title: e.title,
        date: e.date,
        meta: `${e.time} · ${
          departments.find((d) => d.id === e.departmentId)?.shortName || "องค์กร"
        }`,
        taskId: undefined as string | undefined,
        kind: "event" as const,
      }));
    return [...taskItems, ...eventItems]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 4);
  }, [scopedTasks, calendarEvents, departments]);

  const displayedTasks: Task[] = useMemo(() => {
    switch (focusTab) {
      case "today":
        return todayTasks.length > 0 ? todayTasks : continueWorking;
      case "waiting":
        return waitingForMe;
      case "blocked":
        return blockedTasks;
      case "continue":
        return continueWorking;
    }
  }, [focusTab, todayTasks, waitingForMe, blockedTasks, continueWorking]);

  const pinnedAnnouncements = useMemo(
    () =>
      [...announcements]
        .sort((a, b) => Number(b.isPinned) - Number(a.isPinned))
        .slice(0, 2),
    [announcements]
  );

  const pinnedResources = useMemo(() => {
    const fileCards = files.slice(0, 3).map((f) => ({
      id: f.id,
      title: f.name,
      sub: `${f.fileType.toUpperCase()} · ${f.uploadedAt}`,
      href: "/files",
      badge: getFileBadge(f.fileType),
    }));
    const kbCards = knowledgeDocs.slice(0, Math.max(1, 4 - fileCards.length)).map((k) => ({
      id: k.id,
      title: k.title,
      sub: `${k.category} · ${k.updatedAt}`,
      href: "/knowledge",
      badge: { bg: "bg-[#109B68]", label: "SOP" },
    }));
    return [...fileCards, ...kbCards].slice(0, 4);
  }, [files, knowledgeDocs]);

  const statTiles = [
    {
      label: "งานที่ต้องทำวันนี้",
      value: todayTasks.length,
      icon: Clock,
      circleBg: "bg-emerald-100",
      iconColor: "text-[#109B68]",
      onClick: () => setFocusTab("today"),
    },
    {
      label: "รอฉันตรวจสอบ",
      value: waitingForMe.length,
      icon: Users,
      circleBg: "bg-blue-100",
      iconColor: "text-blue-600",
      onClick: () => setFocusTab("waiting"),
    },
    {
      label: "ติดปัญหา (Blocked)",
      value: blockedTasks.length,
      icon: AlertOctagon,
      circleBg: blockedTasks.length > 0 ? "bg-rose-100" : "bg-purple-100",
      iconColor: blockedTasks.length > 0 ? "text-rose-600" : "text-purple-600",
      onClick: () => setFocusTab("blocked"),
    },
    {
      label: "งานเสร็จแล้ว",
      value: completedCount,
      icon: CheckCircle2,
      circleBg: "bg-teal-100",
      iconColor: "text-teal-600",
      onClick: () => setFocusTab("continue"),
    },
  ];

  const getTaskIconBg = (status: Task["status"]) => {
    switch (status) {
      case "Completed":
        return "bg-[#109B68]";
      case "Blocked":
      case "Revision Required":
        return "bg-rose-500";
      case "Pending Review":
        return "bg-amber-500";
      case "On Hold":
        return "bg-purple-600";
      default:
        return "bg-blue-600";
    }
  };

  return (
    <div className="mx-auto max-w-[1380px] space-y-5">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            สวัสดีคุณ {currentUser.name}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            โฟกัสเฉพาะงานที่เกี่ยวข้องกับคุณ กำหนดการใกล้ถึง และอัปเดตล่าสุดจากทีม
          </p>
        </div>

        {departments.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setGroupFilter("all")}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                groupFilter === "all"
                  ? "bg-[#0B1C36] text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              ทุกทีม ({tasks.length})
            </button>
            {departments.slice(0, 4).map((d) => (
              <button
                key={d.id}
                onClick={() => setGroupFilter(d.id)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  groupFilter === d.id
                    ? "bg-[#109B68] text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {d.shortName || d.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Top Row: Team Overview (4 Icon-Circle Tiles) + Recent Activity */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">ภาพรวมทีม</h2>
            <Link
              href="/reports"
              className="text-xs font-semibold text-[#109B68] hover:underline"
            >
              ดูรายงาน
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {statTiles.map((s) => {
              const Icon = s.icon;
              return (
                <button
                  key={s.label}
                  type="button"
                  onClick={s.onClick}
                  className="flex flex-col items-center rounded-2xl border border-slate-100 bg-[#FAFBFD] px-3 py-5 text-center transition hover:border-emerald-200 hover:bg-emerald-50/30"
                >
                  <span
                    className={`flex h-12 w-12 items-center justify-center rounded-full ${s.circleBg}`}
                  >
                    <Icon className={`h-6 w-6 ${s.iconColor}`} />
                  </span>
                  <span className="mt-3 text-3xl font-extrabold leading-none text-slate-900">
                    {s.value}
                  </span>
                  <span className="mt-2 text-xs font-medium text-slate-500">
                    {s.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">อัปเดตล่าสุดจากทีม</h2>
            <Link
              href="/ai"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#109B68] hover:underline"
            >
              <Sparkles className="h-3.5 w-3.5" />
              ให้ AI สรุป
            </Link>
          </div>

          {activityLogs.length === 0 ? (
            <div className="flex h-36 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 text-center">
              <MessageSquare className="h-6 w-6 text-slate-300" />
              <p className="mt-2 text-xs text-slate-400">
                ยังไม่มีความเคลื่อนไหวล่าสุด
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {activityLogs.slice(0, 4).map((log) => {
                const actor = members.find((m) => m.id === log.actorId);
                return (
                  <div
                    key={log.id}
                    className="flex items-center justify-between gap-3 rounded-xl px-1 py-1 transition hover:bg-slate-50"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                        style={{ backgroundColor: actor?.avatarColor || "#0B1C36" }}
                      >
                        {actor?.initials || "WS"}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm text-slate-800">
                          <span className="font-bold text-slate-900">
                            {actor?.name || "สมาชิก"}
                          </span>{" "}
                          {log.action}
                        </p>
                        <p className="truncate text-xs text-slate-400">
                          {log.timestamp}
                          {log.detail ? ` · ${log.detail}` : ""}
                        </p>
                      </div>
                    </div>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500">
                      <FileText className="h-3.5 w-3.5" />
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Middle Row: Focus Tasks + Upcoming Deadlines & Announcements */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                งานที่ต้องทำ & ทำต่อ
              </h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[
                  { id: "today" as FocusTab, label: `วันนี้ (${todayTasks.length})` },
                  { id: "waiting" as FocusTab, label: `รอฉันตรวจ (${waitingForMe.length})` },
                  { id: "blocked" as FocusTab, label: `ติดปัญหา (${blockedTasks.length})` },
                  { id: "continue" as FocusTab, label: `ทำค้างอยู่ (${continueWorking.length})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFocusTab(t.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      focusTab === t.id
                        ? "bg-[#109B68] text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <Link
              href="/tasks"
              className="text-xs font-semibold text-[#109B68] hover:underline"
            >
              ดูทั้งหมด
            </Link>
          </div>

          {displayedTasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-10 text-center">
              <p className="text-sm font-semibold text-slate-600">
                {focusTab === "blocked"
                  ? "เยี่ยมมาก! ไม่มีงานที่ติดปัญหาในตอนนี้"
                  : focusTab === "waiting"
                  ? "ไม่มีงานรอตรวจสอบในตอนนี้"
                  : "ยังไม่มีงานค้างในหมวดนี้"}
              </p>
              <button
                onClick={() => setCreateOpen(true)}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#109B68] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0D875A]"
              >
                <Plus className="h-3.5 w-3.5" />
                สร้างงานใหม่
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {displayedTasks.slice(0, 6).map((task) => {
                const progress = calcTaskProgress(task.subtasks);
                const statusStyle = getStatusStyle(task.status);
                const dept = departments.find((d) => d.id === task.departmentId);
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => setSelectedTaskId(task.id)}
                    className="flex w-full items-center gap-3.5 py-3.5 text-left transition hover:bg-slate-50/80 sm:px-2 sm:rounded-xl"
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white ${getTaskIconBg(
                        task.status
                      )}`}
                    >
                      {task.status === "Blocked" ? (
                        <AlertOctagon className="h-5 w-5" />
                      ) : task.status === "Completed" ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : (
                        <Clock className="h-5 w-5" />
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {task.title}
                        </p>
                        <span className="shrink-0 text-xs font-bold text-slate-500">
                          {progress}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all ${
                            task.status === "Blocked"
                              ? "bg-rose-500"
                              : "bg-[#109B68]"
                          }`}
                          style={{ width: `${Math.max(progress, task.status === "Completed" ? 100 : 4)}%` }}
                        />
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                        <span className="font-mono font-semibold text-slate-500">
                          {task.code}
                        </span>
                        {dept && <span>· {dept.shortName || dept.name}</span>}
                        {task.blockedReason && task.status === "Blocked" && (
                          <span className="truncate font-semibold text-rose-600">
                            · ติดปัญหา: {task.blockedReason}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="hidden shrink-0 flex-col items-end gap-1 sm:flex">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
                        {task.status}
                      </span>
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${getPriorityStyle(
                          task.priority
                        )}`}
                      >
                        ส่ง {formatThaiShortDate(task.dueDate)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <div className="flex flex-col gap-5 lg:col-span-5">
          {/* Upcoming Deadlines & Events */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                กำหนดส่ง & กิจกรรมใกล้ถึง
              </h2>
              <Link
                href="/calendar"
                className="text-xs font-semibold text-[#109B68] hover:underline"
              >
                ดูปฏิทิน
              </Link>
            </div>

            {upcomingDeadlines.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400">
                ยังไม่มีกำหนดการที่กำลังจะถึง
              </p>
            ) : (
              <div className="space-y-2.5">
                {upcomingDeadlines.map((ev) => {
                  const box = parseDateBox(ev.date);
                  return (
                    <div
                      key={ev.id}
                      onClick={() => ev.taskId && setSelectedTaskId(ev.taskId)}
                      className={`flex items-center gap-3 rounded-xl border border-slate-100 bg-[#FAFBFD] p-2.5 transition ${
                        ev.taskId ? "cursor-pointer hover:border-emerald-200 hover:bg-emerald-50/30" : ""
                      }`}
                    >
                      <div
                        className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border bg-white ${
                          ev.kind === "blocked" ? "border-rose-200 text-rose-600" : "border-slate-200 text-slate-800"
                        }`}
                      >
                        <span className="text-[10px] font-bold uppercase leading-none text-slate-400">
                          {box.month}
                        </span>
                        <span className="mt-0.5 text-lg font-extrabold leading-none">
                          {box.day}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {ev.title}
                        </p>
                        <p className="truncate text-xs text-slate-500">{ev.meta}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Pinned Announcements */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-base font-bold text-slate-900">
                <Megaphone className="h-4 w-4 text-[#109B68]" />
                ประกาศสำคัญ
              </h2>
              <Link
                href="/announcements"
                className="text-xs font-semibold text-[#109B68] hover:underline"
              >
                ดูทั้งหมด
              </Link>
            </div>

            {pinnedAnnouncements.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-400">
                ยังไม่มีประกาศในระบบ
              </p>
            ) : (
              <div className="space-y-2.5">
                {pinnedAnnouncements.map((a) => {
                  const acked = a.acknowledgedByIds.includes(currentUser.id);
                  return (
                    <div
                      key={a.id}
                      className="rounded-xl border border-slate-100 bg-[#FAFBFD] p-3"
                    >
                      <p className="truncate text-sm font-bold text-slate-900">
                        {a.title}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                        {a.content}
                      </p>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-[11px] text-slate-400">
                          รับทราบ {a.acknowledgedByIds.length} คน
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleAcknowledgeAnnouncement(a.id)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                            acked
                              ? "bg-emerald-100 text-[#0D875A]"
                              : "bg-[#0B1C36] text-white hover:bg-[#109B68]"
                          }`}
                        >
                          <Check className="h-3 w-3" />
                          {acked ? "รับทราบแล้ว" : "กดรับทราบ"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Bottom Row: Pinned Resources & Knowledge Strip */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            ทรัพยากรและคู่มือปักหมุด
          </h2>
          <div className="flex items-center gap-3 text-xs font-semibold">
            <Link href="/knowledge" className="text-[#109B68] hover:underline">
              คลังความรู้
            </Link>
            <Link
              href="/files"
              className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900"
            >
              คลังไฟล์ <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {pinnedResources.length === 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-4">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <FolderOpen className="h-4 w-4 text-slate-400" />
              <span>ยังไม่มีไฟล์หรือคู่มือปักหมุด เริ่มเพิ่มคู่มือ SOP หรืออัปโหลดไฟล์งานแรกได้เลย</span>
            </div>
            <Link
              href="/knowledge"
              className="inline-flex items-center gap-1 rounded-lg bg-[#0B1C36] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#109B68]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              เปิดคลังความรู้
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {pinnedResources.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-3 transition hover:border-emerald-300 hover:bg-emerald-50/30"
              >
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[10px] font-extrabold text-white ${item.badge.bg}`}
                >
                  {item.badge.label}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">
                    {item.title}
                  </p>
                  <p className="truncate text-xs text-slate-400">{item.sub}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <TaskModal taskId={selectedTaskId} onClose={() => setSelectedTaskId(null)} />
      <CreateTaskModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(id) => setSelectedTaskId(id)}
      />
    </div>
  );
}
