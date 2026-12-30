"use client";

import React, { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Plus, Sparkles, Trash2, X } from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { TASK_TEMPLATES } from "@/data/seed";
import { getDefaultDueDateIso } from "@/lib/utils";
import { TaskPriority } from "@/types/workspace";

interface CreateTaskModalProps {
  open: boolean;
  onClose: () => void;
  initialTitle?: string;
  initialDescription?: string;
  initialDepartmentId?: string;
  initialAssigneeIds?: string[];
  initialDueDate?: string;
  sourceMessageId?: string;
  sourceChannelName?: string;
  onCreated?: (taskId: string) => void;
}

export function CreateTaskModal({
  open,
  onClose,
  initialTitle = "",
  initialDescription = "",
  initialDepartmentId,
  initialAssigneeIds,
  initialDueDate,
  sourceMessageId,
  sourceChannelName,
  onCreated,
}: CreateTaskModalProps) {
  const { departments, members, currentUser, createTask, addDepartment } =
    useWorkspace();

  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);
  const [departmentId, setDepartmentId] = useState(
    initialDepartmentId || departments[0]?.id || ""
  );
  const [showQuickGroup, setShowQuickGroup] = useState(false);
  const [quickGroupName, setQuickGroupName] = useState("");
  const [quickGroupCategory, setQuickGroupCategory] = useState("งานมหาวิทยาลัย");
  const [showMore, setShowMore] = useState(false);
  const [objective, setObjective] = useState("");
  const [reviewerId, setReviewerId] = useState("");
  const [projectName, setProjectName] = useState("General Operations");
  const [priority, setPriority] = useState<TaskPriority>("Medium");
  const [dueDate, setDueDate] = useState(
    initialDueDate || getDefaultDueDateIso(3)
  );
  const [assigneeIds, setAssigneeIds] = useState<string[]>(
    initialAssigneeIds && initialAssigneeIds.length > 0
      ? initialAssigneeIds
      : [currentUser.id]
  );
  const [subtasks, setSubtasks] = useState<string[]>([
    "วางแผนและเตรียมข้อมูล",
    "ดำเนินการและตรวจสอบ",
    "ส่งงานให้เรียบร้อย",
  ]);
  const [newSubtask, setNewSubtask] = useState("");

  useEffect(() => {
    if (open) {
      setTitle(initialTitle);
      setDescription(initialDescription);
      setObjective("");
      setReviewerId("");
      setDepartmentId(initialDepartmentId || departments[0]?.id || "");
      setDueDate(initialDueDate || getDefaultDueDateIso(3));
      setAssigneeIds(
        initialAssigneeIds && initialAssigneeIds.length > 0
          ? initialAssigneeIds
          : [currentUser.id]
      );
    }
  }, [
    open,
    initialTitle,
    initialDescription,
    initialDepartmentId,
    initialAssigneeIds,
    initialDueDate,
    departments,
    currentUser.id,
  ]);

  if (!open) return null;

  const eligibleMembers = departmentId
    ? members.filter(
        (m) =>
          m.departmentIds.includes(departmentId) ||
          m.primaryDepartmentId === departmentId
      )
    : members;
  const assignableList = eligibleMembers.length > 0 ? eligibleMembers : members;

  const applyTemplate = (tplId: string) => {
    const tpl = TASK_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    setTitle(tpl.name);
    setDescription(tpl.description);
    if (departments.some((d) => d.id === tpl.departmentId)) {
      setDepartmentId(tpl.departmentId);
    }
    setPriority(tpl.priority);
    setSubtasks([...tpl.subtasks]);
  };

  const toggleAssignee = (id: string) => {
    setAssigneeIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAddSubtask = () => {
    if (!newSubtask.trim()) return;
    setSubtasks((prev) => [...prev, newSubtask.trim()]);
    setNewSubtask("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const task = createTask({
      title: title.trim(),
      description: description.trim(),
      objective: objective.trim() || undefined,
      reviewerId: reviewerId || undefined,
      departmentId,
      projectName,
      assigneeIds,
      priority,
      dueDate,
      subtasks,
      sourceMessageId,
      sourceChannelName,
    });
    onCreated?.(task.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-sm sm:p-4">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {sourceMessageId ? "สร้างงานจากข้อความแชท" : "สร้างงานใหม่"}
            </h2>
            {sourceChannelName && (
              <p className="mt-0.5 text-xs font-medium text-blue-600">
                เชื่อมโยงจากห้อง {sourceChannelName}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6">
          {/* Quick Templates */}
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Sparkles className="h-3.5 w-3.5 text-blue-600" />
              <span>เลือกแม่แบบด่วน (ไม่บังคับ)</span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {TASK_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl.id)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                >
                  + {tpl.name}
                </button>
              ))}
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-800">
              ชื่องาน *
            </label>
            <input
              autoFocus
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="พิมพ์ชื่องาน เช่น ส่งรายงานวิชา CS, ทำสไลด์พรีเซนต์..."
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-base text-slate-900 outline-none focus:border-[#109B68] focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* Group + Due Date */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-sm font-semibold text-slate-800">
                  กลุ่มงาน
                </label>
                <button
                  type="button"
                  onClick={() => setShowQuickGroup((v) => !v)}
                  className="text-xs font-bold text-blue-600 hover:underline"
                >
                  {showQuickGroup ? "ปิด" : "+ สร้างกลุ่มใหม่"}
                </button>
              </div>
              <select
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-[#109B68]"
              >
                <option value="">งานส่วนตัว (ไม่ต้องเข้ากลุ่ม)</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                วันกำหนดส่ง
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#109B68]"
              />
            </div>
          </div>

          {showQuickGroup && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-blue-200 bg-blue-50/50 p-3">
              <input
                value={quickGroupName}
                onChange={(e) => setQuickGroupName(e.target.value)}
                placeholder="ชื่อกลุ่มใหม่ เช่น วิชา CS302, งานฟรีแลนซ์..."
                className="min-w-[160px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none"
              />
              <select
                value={quickGroupCategory}
                onChange={(e) => setQuickGroupCategory(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
              >
                <option value="งานมหาวิทยาลัย">งานมหาวิทยาลัย</option>
                <option value="งานบริษัท / ฝึกงาน">งานบริษัท / ฝึกงาน</option>
                <option value="โปรเจกต์ทีม / กิจกรรม">โปรเจกต์ทีม / กิจกรรม</option>
                <option value="ส่วนตัว / ทั่วไป">ส่วนตัว / ทั่วไป</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  if (!quickGroupName.trim()) return;
                  const created = addDepartment(
                    quickGroupName,
                    quickGroupName.slice(0, 3),
                    `กลุ่มงาน ${quickGroupName}`,
                    currentUser.id,
                    quickGroupCategory
                  );
                  setDepartmentId(created.id);
                  setQuickGroupName("");
                  setShowQuickGroup(false);
                }}
                className="rounded-lg bg-[#109B68] px-3 py-2 text-xs font-bold text-white"
              >
                บันทึกกลุ่ม
              </button>
            </div>
          )}

          {/* Priority Pill Selector */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-800">
              ระดับความสำคัญ
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { val: "High" as TaskPriority, label: "ด่วนมาก (High)" },
                { val: "Medium" as TaskPriority, label: "ปานกลาง" },
                { val: "Low" as TaskPriority, label: "ทั่วไป (Low)" },
              ].map((p) => (
                <button
                  key={p.val}
                  type="button"
                  onClick={() => setPriority(p.val)}
                  className={`rounded-xl border py-2 text-xs font-bold transition ${
                    priority === p.val
                      ? p.val === "High"
                        ? "border-rose-500 bg-rose-50 text-rose-700"
                        : p.val === "Medium"
                        ? "border-amber-500 bg-amber-50 text-amber-700"
                        : "border-emerald-500 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Direct Assignee Delegation Picker */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-sm font-semibold text-slate-800">
                มอบหมายงานให้ ({assigneeIds.length} คน)
              </label>
              <span className="text-xs text-slate-400">
                ทุกคนในกลุ่มสามารถเลือกมอบหมายงานได้
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {assignableList.map((m) => {
                const selected = assigneeIds.includes(m.id);
                const groupRole = departmentId
                  ? m.departmentRoles?.[departmentId] || m.title
                  : m.title;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleAssignee(m.id)}
                    className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      selected
                        ? "border-[#109B68] bg-emerald-50 text-[#0D875A]"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white"
                      style={{ backgroundColor: m.avatarColor }}
                    >
                      {m.initials}
                    </span>
                    <span>{m.name}</span>
                    {groupRole && (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">
                        {groupRole}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Checklist */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-800">
              ขั้นตอนย่อย (Checklist)
            </label>
            <div className="space-y-1.5">
              {subtasks.map((st, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700"
                >
                  <span>
                    {idx + 1}. {st}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSubtasks((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="p-1 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              <input
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddSubtask();
                  }
                }}
                placeholder="เพิ่มขั้นตอนย่อย..."
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-600"
              />
              <button
                type="button"
                onClick={handleAddSubtask}
                className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" />
                เพิ่ม
              </button>
            </div>
          </div>

          {/* Collapsible More Details */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <button
              type="button"
              onClick={() => setShowMore((v) => !v)}
              className="flex w-full items-center justify-between text-xs font-bold text-slate-700"
            >
              <span>รายละเอียดเพิ่มเติม & มอบหมายผู้รับผิดชอบ</span>
              {showMore ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>

            {showMore && (
              <div className="mt-3 space-y-3 border-t border-slate-200/70 pt-3">
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="รายละเอียดเพิ่มเติมหรือลิงก์อ้างอิง..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-blue-600"
                />
                <input
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                  placeholder="เป้าหมายของงาน / ผลลัพธ์ที่ต้องการ (Objective)"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#109B68]"
                />
                <select
                  value={reviewerId}
                  onChange={(e) => setReviewerId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#109B68]"
                >
                  <option value="">ผู้ตรวจสอบ (ไม่ระบุ = ผู้สั่งงาน)</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.role})
                    </option>
                  ))}
                </select>
                <input
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="ชื่อโปรเจกต์ (ถ้ามี)"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-blue-600"
                />
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#109B68] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0D875A]"
            >
              บันทึกงานใหม่
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
