"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Building2,
  CheckSquare,
  FileText,
  MessageSquare,
  Plus,
  Users,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { calcTaskProgress, getStatusStyle } from "@/lib/utils";
import { TaskModal } from "@/components/TaskModal";

export default function DepartmentsPage() {
  const {
    departments,
    members,
    tasks,
    files,
    channels,
    currentUser,
    addDepartment,
  } = useWorkspace();

  const [activeDeptId, setActiveDeptId] = useState(departments[0]?.id ?? "dept-mkt");
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newShort, setNewShort] = useState("");
  const [newDesc, setNewDesc] = useState("");

  const activeDept =
    departments.find((d) => d.id === activeDeptId) ?? departments[0] ?? null;

  if (!activeDept) {
    return (
      <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-500">
        กำลังโหลดข้อมูลแผนกจาก Supabase...
      </div>
    );
  }
  const deptMembers = members.filter((m) =>
    m.departmentIds.includes(activeDept.id)
  );
  const deptHead = members.find((m) => m.id === activeDept.headId);
  const deptTasks = tasks.filter((t) => t.departmentId === activeDept.id);
  const deptFiles = files.filter((f) => f.departmentId === activeDept.id);
  const deptChannel = channels.find(
    (c) => c.kind === "department" && c.departmentId === activeDept.id
  );

  const handleAddDept = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addDepartment(
      newName.trim(),
      newShort.trim() || newName.trim().slice(0, 3),
      newDesc.trim() || "แผนกงานภายในองค์กร",
      currentUser.id
    );
    setNewName("");
    setNewShort("");
    setNewDesc("");
    setShowAdd(false);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            Workspace / Multi-Department Architecture
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
            พื้นที่ทำงานแยกตามแผนก (Departments)
          </h1>
          <p className="text-sm text-slate-500">
            แต่ละแผนกมีงาน สมาชิก เอกสาร และห้องแชทถาวรของตัวเอง พร้อมสั่งงานข้ามแผนกได้
          </p>
        </div>

        {currentUser.role === "Admin" && (
          <button
            onClick={() => setShowAdd((v) => !v)}
            className="flex items-center gap-1.5 self-start rounded-xl bg-[#1E3A8A] px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-800"
          >
            <Plus className="h-4 w-4" />
            <span>เพิ่มแผนกใหม่</span>
          </button>
        )}
      </div>

      {showAdd && (
        <form
          onSubmit={handleAddDept}
          className="grid grid-cols-1 gap-3 rounded-2xl border border-blue-200 bg-blue-50/40 p-4 sm:grid-cols-4"
        >
          <input
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="ชื่อแผนก เช่น HR & People"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none"
          />
          <input
            value={newShort}
            onChange={(e) => setNewShort(e.target.value)}
            placeholder="ตัวย่อ เช่น HR"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none"
          />
          <input
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="คำอธิบายหน้าที่ของแผนก"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#1E3A8A] px-4 py-2 text-xs font-bold text-white"
          >
            บันทึกแผนก
          </button>
        </form>
      )}

      {/* Department Tabs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {departments.map((d) => {
          const active = d.id === activeDept.id;
          const count = tasks.filter((t) => t.departmentId === d.id).length;
          return (
            <button
              key={d.id}
              onClick={() => setActiveDeptId(d.id)}
              className={`rounded-2xl border p-4 text-left transition ${
                active
                  ? "border-[#1E3A8A] bg-[#1E3A8A] text-white shadow-md"
                  : "border-slate-200 bg-white text-slate-800 hover:border-blue-300"
              }`}
            >
              <div className="flex items-center justify-between">
                <Building2
                  className={`h-4 w-4 ${active ? "text-blue-200" : "text-slate-400"}`}
                />
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {count} งาน
                </span>
              </div>
              <p className="mt-2.5 text-sm font-extrabold">{d.name}</p>
              <p
                className={`mt-0.5 line-clamp-1 text-[11px] ${
                  active ? "text-blue-100" : "text-slate-500"
                }`}
              >
                {d.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Selected Department Space */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: Department Info & Members */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <span
                className={`rounded-lg px-2.5 py-1 text-xs font-bold ${activeDept.badgeBg} ${activeDept.badgeText}`}
              >
                {activeDept.shortName}
              </span>
              {deptChannel && (
                <Link
                  href={`/chat?channel=${deptChannel.id}`}
                  className="flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>ห้อง #{deptChannel.name}</span>
                </Link>
              )}
            </div>
            <h2 className="mt-3 text-lg font-extrabold text-slate-900">
              {activeDept.name} Department
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {activeDept.description}
            </p>
            <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
              <span className="text-slate-400">หัวหน้าแผนก: </span>
              <span className="font-bold text-slate-900">
                {deptHead?.name ?? "-"}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
              <Users className="h-4 w-4 text-blue-600" />
              สมาชิกในแผนก ({deptMembers.length})
            </h3>
            <div className="space-y-2.5">
              {deptMembers.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 p-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white"
                      style={{ backgroundColor: m.avatarColor }}
                    >
                      {m.initials}
                    </span>
                    <div>
                      <p className="text-xs font-bold text-slate-900">{m.name}</p>
                      <p className="text-[11px] text-slate-500">{m.title}</p>
                    </div>
                  </div>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                    {m.role}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right 2 cols: Tasks & Files */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
              <CheckSquare className="h-4 w-4 text-blue-600" />
              งานของแผนก {activeDept.name} ({deptTasks.length})
            </h3>
            <div className="space-y-2.5">
              {deptTasks.map((task) => {
                const st = getStatusStyle(task.status);
                const progress = calcTaskProgress(task.subtasks);
                return (
                  <button
                    key={task.id}
                    onClick={() => setSelectedTaskId(task.id)}
                    className="flex w-full items-center justify-between rounded-xl border border-slate-200/80 p-3.5 text-left transition hover:border-blue-300 hover:bg-slate-50/50"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        <span className="mr-2 font-mono text-xs text-slate-400">
                          {task.code}
                        </span>
                        {task.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {task.projectName} · ความคืบหน้า {progress}%
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.bg} ${st.text}`}
                    >
                      {task.status}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
              <FileText className="h-4 w-4 text-emerald-600" />
              ไฟล์และเอกสารของแผนก ({deptFiles.length})
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {deptFiles.map((f) => (
                <Link
                  key={f.id}
                  href="/files"
                  className="rounded-xl border border-slate-200 p-3.5 transition hover:border-blue-300"
                >
                  <p className="text-xs font-bold text-slate-900">{f.name}</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    V{f.currentVersion} · {f.size} · อัปเดต {f.uploadedAt}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      <TaskModal taskId={selectedTaskId} onClose={() => setSelectedTaskId(null)} />
    </div>
  );
}
