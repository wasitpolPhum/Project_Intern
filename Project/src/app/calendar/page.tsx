"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { TaskModal } from "@/components/TaskModal";
import { formatThaiShortDate, getTodayIso } from "@/lib/utils";
import { CalendarEvent } from "@/types/workspace";

const THAI_MONTH_NAMES = [
  "มกราคม",
  "กุมภาพันธ์",
  "มีนาคม",
  "เมษายน",
  "พฤษภาคม",
  "มิถุนายน",
  "กรกฎาคม",
  "สิงหาคม",
  "กันยายน",
  "ตุลาคม",
  "พฤศจิกายน",
  "ธันวาคม",
];

export default function CalendarPage() {
  const { calendarEvents, tasks, departments, addCalendarEvent } = useWorkspace();

  const todayIso = useMemo(() => getTodayIso(), []);
  const initialDate = useMemo(() => new Date(), []);

  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth()); // 0..11
  const [selectedDay, setSelectedDay] = useState(todayIso);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("10:00");
  const [type, setType] = useState<CalendarEvent["type"]>("meeting");
  const [deptId, setDeptId] = useState(departments[0]?.id ?? "");

  useEffect(() => {
    if ((!deptId || !departments.some((d) => d.id === deptId)) && departments[0]) {
      setDeptId(departments[0].id);
    }
  }, [departments, deptId]);

  const combinedEvents = useMemo(() => {
    const existingTaskIds = new Set(
      calendarEvents.map((e) => e.taskId).filter(Boolean)
    );
    const taskEvents: CalendarEvent[] = tasks
      .filter((t) => t.dueDate && !existingTaskIds.has(t.id))
      .map((t) => ({
        id: `task-due-${t.id}`,
        title: `Deadline: ${t.title} (${t.code})`,
        date: t.dueDate,
        time: "17:00",
        type: "deadline",
        departmentId: t.departmentId,
        taskId: t.id,
      }));
    return [...calendarEvents, ...taskEvents];
  }, [calendarEvents, tasks]);

  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const leadingEmpty = Array.from({ length: firstDayOfWeek }, (_, i) => i);
  const dayNumbers = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const dayEvents = combinedEvents.filter((ev) => ev.date === selectedDay);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDay(todayIso);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addCalendarEvent(title, selectedDay, time, type, deptId || "");
    setTitle("");
    setShowAdd(false);
  };

  return (
    <div className="mx-auto max-w-[1380px] space-y-5">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            ปฏิทินงานและกำหนดส่ง — {THAI_MONTH_NAMES[viewMonth]} {viewYear + 543}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            ซิงค์กำหนดส่งของทุกงาน (Deadline) และนัดหมายประชุมของทุกทีมไว้ในปฏิทินเดียว
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="เดือนก่อน"
              className="rounded-lg p-1.5 text-slate-600 hover:bg-white hover:text-slate-900"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goToday}
              className="rounded-lg px-3 py-1 text-xs font-bold text-slate-700 hover:bg-white"
            >
              วันนี้
            </button>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="เดือนถัดไป"
              className="rounded-lg p-1.5 text-slate-600 hover:bg-white hover:text-slate-900"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#109B68] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#0D875A]"
          >
            <Plus className="h-4 w-4" />
            <span>เพิ่มนัดหมาย ({formatThaiShortDate(selectedDay)})</span>
          </button>
        </div>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 sm:grid-cols-5"
        >
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="ชื่อนัดหมายหรือกิจกรรม..."
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#109B68] sm:col-span-2"
          />
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
          />
          <select
            value={deptId}
            onChange={(e) => setDeptId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
          >
            <option value="">ทั่วไป / ทุกทีม</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <select
              value={type}
              onChange={(e) => setType(e.target.value as CalendarEvent["type"])}
              className="flex-1 rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs"
            >
              <option value="meeting">Meeting</option>
              <option value="event">Event</option>
              <option value="deadline">Deadline</option>
            </select>
            <button
              type="submit"
              className="rounded-xl bg-[#109B68] px-4 py-2 text-xs font-bold text-white hover:bg-[#0D875A]"
            >
              เพิ่ม
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Calendar Grid */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-8">
          <div className="mb-3 grid grid-cols-7 text-center text-[11px] font-bold uppercase text-slate-400">
            {["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."].map((d) => (
              <div key={d} className="py-2">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {leadingEmpty.map((i) => (
              <div
                key={`empty-${i}`}
                className="min-h-[54px] rounded-xl bg-slate-50/50 sm:min-h-[84px]"
              />
            ))}
            {dayNumbers.map((day) => {
              const iso = `${monthPrefix}-${String(day).padStart(2, "0")}`;
              const evs = combinedEvents.filter((e) => e.date === iso);
              const isSelected = iso === selectedDay;
              const isToday = iso === todayIso;

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedDay(iso)}
                  className={`flex min-h-[54px] flex-col rounded-xl border p-1 text-left transition sm:min-h-[84px] sm:p-2 ${
                    isSelected
                      ? "border-[#109B68] bg-emerald-50/60 ring-2 ring-emerald-100"
                      : "border-slate-100 bg-white hover:border-emerald-200"
                  }`}
                >
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                      isToday
                        ? "bg-[#109B68] text-white"
                        : isSelected
                        ? "text-[#0D875A]"
                        : "text-slate-700"
                    }`}
                  >
                    {day}
                  </span>
                  <div className="mt-1 space-y-1">
                    {evs.slice(0, 2).map((ev) => (
                      <span
                        key={ev.id}
                        className={`block truncate rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          ev.type === "deadline"
                            ? "bg-rose-50 text-rose-700"
                            : ev.type === "meeting"
                            ? "bg-blue-50 text-blue-700"
                            : "bg-emerald-50 text-[#0D875A]"
                        }`}
                      >
                        {ev.title}
                      </span>
                    ))}
                    {evs.length > 2 && (
                      <span className="block px-1 text-[10px] font-bold text-slate-400">
                        +{evs.length - 2} รายการ
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Details */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <CalendarIcon className="h-4 w-4 text-[#109B68]" />
              กำหนดการวันที่ {formatThaiShortDate(selectedDay)}
            </h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
              {dayEvents.length} รายการ
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {dayEvents.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-400">
                ไม่มีกำหนดการในวันนี้
              </div>
            ) : (
              dayEvents.map((ev) => {
                const dept = departments.find((d) => d.id === ev.departmentId);
                return (
                  <div
                    key={ev.id}
                    onClick={() => ev.taskId && setSelectedTaskId(ev.taskId)}
                    className={`rounded-xl border border-slate-200 bg-[#FAFBFD] p-3.5 transition ${
                      ev.taskId
                        ? "cursor-pointer hover:border-[#109B68] hover:bg-emerald-50/40"
                        : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          ev.type === "deadline"
                            ? "bg-rose-100 text-rose-700"
                            : ev.type === "meeting"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-emerald-100 text-[#0D875A]"
                        }`}
                      >
                        {ev.type}
                      </span>
                      <span className="flex items-center gap-1 text-[11px] text-slate-400">
                        <Clock className="h-3 w-3" />
                        {ev.time}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-slate-900">
                      {ev.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {dept?.name ?? "ทุกทีม"}
                      {ev.taskId ? " · กดเพื่อเปิดรายละเอียดงาน" : ""}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      <TaskModal taskId={selectedTaskId} onClose={() => setSelectedTaskId(null)} />
    </div>
  );
}
