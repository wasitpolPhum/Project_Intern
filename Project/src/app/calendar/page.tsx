"use client";

import React, { useEffect, useState } from "react";
import { Calendar as CalendarIcon, Clock, Plus } from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { TaskModal } from "@/components/TaskModal";
import { CalendarEvent } from "@/types/workspace";

export default function CalendarPage() {
  const { calendarEvents, departments, addCalendarEvent } = useWorkspace();
  const [selectedDay, setSelectedDay] = useState("2026-12-16");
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

  // December 2026 starts on Tuesday (index 2: Sun=0, Mon=1, Tue=2) and has 31 days
  const daysInDec = Array.from({ length: 31 }, (_, i) => i + 1);
  const leadingEmpty = [0, 1]; // Sun, Mon

  const dayEvents = calendarEvents.filter((ev) => ev.date === selectedDay);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addCalendarEvent(title, selectedDay, time, type, deptId);
    setTitle("");
    setShowAdd(false);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            Workspace / Shared Calendar
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
            ปฏิทินงานและกำหนดส่ง — ธันวาคม 2026
          </h1>
          <p className="text-sm text-slate-500">
            ซิงค์กำหนดส่งของทุกงาน (Deadline) และนัดหมายประชุมของทุกแผนกไว้ในที่เดียว
          </p>
        </div>

        <button
          onClick={() => setShowAdd((v) => !v)}
          className="flex items-center gap-1.5 self-start rounded-xl bg-[#1E3A8A] px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-800"
        >
          <Plus className="h-4 w-4" />
          <span>เพิ่มนัดหมายในวันที่ {selectedDay.slice(8)} ธ.ค.</span>
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 gap-3 rounded-2xl border border-blue-200 bg-blue-50/40 p-4 sm:grid-cols-5"
        >
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="ชื่อนัดหมายหรือกิจกรรม..."
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:col-span-2"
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
              className="rounded-xl bg-[#1E3A8A] px-4 py-2 text-xs font-bold text-white"
            >
              เพิ่ม
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Calendar Grid */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card lg:col-span-8">
          <div className="mb-3 grid grid-cols-7 text-center text-[11px] font-bold uppercase text-slate-400">
            {["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."].map((d) => (
              <div key={d} className="py-2">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {leadingEmpty.map((i) => (
              <div key={`empty-${i}`} className="min-h-[54px] rounded-xl bg-slate-50/50 sm:min-h-[84px]" />
            ))}
            {daysInDec.map((day) => {
              const iso = `2026-12-${String(day).padStart(2, "0")}`;
              const evs = calendarEvents.filter((e) => e.date === iso);
              const isSelected = iso === selectedDay;
              const isToday = iso === "2026-12-14";

              return (
                <button
                  key={iso}
                  onClick={() => setSelectedDay(iso)}
                  className={`flex min-h-[54px] flex-col rounded-xl border p-1 text-left transition sm:min-h-[84px] sm:p-2 ${
                    isSelected
                      ? "border-[#1E3A8A] bg-blue-50/60 ring-2 ring-blue-100"
                      : "border-slate-100 bg-white hover:border-blue-200"
                  }`}
                >
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                      isToday
                        ? "bg-[#1E3A8A] text-white"
                        : "text-slate-700"
                    }`}
                  >
                    {day}
                  </span>
                  {/* Mobile dot indicators */}
                  {evs.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1 sm:hidden">
                      {evs.slice(0, 3).map((e) => (
                        <span
                          key={e.id}
                          className={`h-1.5 w-1.5 rounded-full ${
                            e.type === "deadline"
                              ? "bg-rose-500"
                              : e.type === "meeting"
                              ? "bg-blue-600"
                              : "bg-emerald-500"
                          }`}
                        />
                      ))}
                    </div>
                  )}
                  <div className="mt-1 hidden space-y-1 sm:block">
                    {evs.slice(0, 2).map((e) => (
                      <div
                        key={e.id}
                        className={`truncate rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          e.type === "deadline"
                            ? "bg-rose-50 text-rose-700"
                            : e.type === "meeting"
                            ? "bg-blue-50 text-blue-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {e.title}
                      </div>
                    ))}
                    {evs.length > 2 && (
                      <span className="text-[10px] font-bold text-slate-400">
                        +{evs.length - 2} เพิ่มเติม
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Agenda */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card lg:col-span-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <CalendarIcon className="h-4 w-4 text-blue-600" />
            <h2 className="text-sm font-extrabold text-slate-900">
              กำหนดการวันที่ {parseInt(selectedDay.slice(8), 10)} ธันวาคม 2026
            </h2>
          </div>

          <div className="mt-4 space-y-3">
            {dayEvents.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-400">
                ไม่มีกำหนดส่งหรือนัดหมายในวันนี้
              </p>
            ) : (
              dayEvents.map((ev) => {
                const dept = departments.find((d) => d.id === ev.departmentId);
                return (
                  <div
                    key={ev.id}
                    onClick={() => ev.taskId && setSelectedTaskId(ev.taskId)}
                    className={`rounded-xl border border-slate-200 p-3.5 ${
                      ev.taskId
                        ? "cursor-pointer hover:border-blue-300 hover:bg-blue-50/30"
                        : ""
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                          ev.type === "deadline"
                            ? "bg-rose-50 text-rose-700"
                            : ev.type === "meeting"
                            ? "bg-blue-50 text-blue-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {ev.type}
                      </span>
                      <span className="flex items-center gap-1 text-[11px] text-slate-500">
                        <Clock className="h-3 w-3" />
                        {ev.time} น.
                      </span>
                    </div>
                    <p className="mt-2 text-xs font-bold text-slate-900">
                      {ev.title}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      แผนก: {dept?.name}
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
