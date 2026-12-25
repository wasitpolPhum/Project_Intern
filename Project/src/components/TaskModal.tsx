"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertOctagon,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Clock,
  FileText,
  History,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  Square,
  Upload,
  X,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import {
  calcTaskProgress,
  formatThaiShortDate,
  getPriorityStyle,
  getStatusStyle,
} from "@/lib/utils";
import { TaskStatus } from "@/types/workspace";

interface TaskModalProps {
  taskId: string | null;
  onClose: () => void;
}

const ALL_STATUSES: TaskStatus[] = [
  "To Do",
  "In Progress",
  "Pending Review",
  "Revision Required",
  "Blocked",
  "Completed",
  "On Hold",
];

export function TaskModal({ taskId, onClose }: TaskModalProps) {
  const {
    tasks,
    departments,
    members,
    activityLogs,
    currentUser,
    updateTaskStatus,
    updateTaskAssignees,
    updateTaskMeta,
    toggleSubtask,
    addSubtask,
    addTaskComment,
    submitTaskWork,
    reviewTaskSubmission,
    toggleRevisionItem,
  } = useWorkspace();

  const [activeTab, setActiveTab] = useState<
    "overview" | "submissions" | "discussion" | "history"
  >("overview");
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");
  const [commentText, setCommentText] = useState("");
  const [submitFileName, setSubmitFileName] = useState("");
  const [submitNotes, setSubmitNotes] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [revisionItemsInput, setRevisionItemsInput] = useState("");

  if (!taskId) return null;
  const task = tasks.find((t) => t.id === taskId);
  if (!task) return null;

  const dept = departments.find((d) => d.id === task.departmentId);
  const creator = members.find((m) => m.id === task.createdById);
  const assignees = members.filter((m) => task.assigneeIds.includes(m.id));
  const progress = calcTaskProgress(task.subtasks);
  const doneCount = task.subtasks.filter((s) => s.done).length;
  const statusStyle = getStatusStyle(task.status);
  const taskLogs = activityLogs.filter((l) => l.taskId === task.id);

  const canReview =
    currentUser.role === "Admin" ||
    currentUser.role === "Department Head" ||
    currentUser.role === "Manager" ||
    currentUser.id === task.createdById;

  const handleAddSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubtaskTitle.trim()) return;
    addSubtask(task.id, newSubtaskTitle);
    setNewSubtaskTitle("");
  };

  const handleSendComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    addTaskComment(task.id, commentText);
    setCommentText("");
  };

  const handleSubmitWork = (e: React.FormEvent) => {
    e.preventDefault();
    const defaultName =
      submitFileName.trim() ||
      `${task.code}_Deliverable_V${task.submissions.length + 1}.pdf`;
    submitTaskWork(task.id, defaultName, submitNotes);
    setSubmitFileName("");
    setSubmitNotes("");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/45 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-3xl flex-col border-l border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div className="min-w-0 pr-4">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-600">
                {task.code}
              </span>
              {dept && (
                <span
                  className={`rounded-md px-2 py-0.5 text-xs font-semibold ${dept.badgeBg} ${dept.badgeText}`}
                >
                  {dept.name}
                </span>
              )}
              <span
                className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${getPriorityStyle(
                  task.priority
                )}`}
              >
                {task.priority}
              </span>
              {task.sourceChannelName && (
                <Link
                  href="/chat"
                  onClick={onClose}
                  className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 hover:underline"
                >
                  เชื่อมจาก {task.sourceChannelName}
                </Link>
              )}
            </div>
            <h2 className="text-lg font-bold text-slate-900">{task.title}</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              โครงการ: {task.projectName} · สั่งงานโดย {creator?.name ?? "Unknown"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Status + Progress Bar */}
        <div className="grid grid-cols-1 gap-4 border-b border-slate-100 bg-slate-50/70 px-6 py-3.5 sm:grid-cols-2">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-500">สถานะ:</span>
            <select
              value={task.status}
              onChange={(e) => updateTaskStatus(task.id, e.target.value as TaskStatus)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold outline-none ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`}
            >
              {ALL_STATUSES.map((st) => {
                const labels: Record<TaskStatus, string> = {
                  "To Do": "ยังไม่เริ่ม (To Do)",
                  "In Progress": "กำลังทำ (In Progress)",
                  "Pending Review": "รอตรวจสอบ (Pending Review)",
                  "Revision Required": "ต้องแก้ไข (Revision Required)",
                  Blocked: "ติดปัญหา (Blocked)",
                  Completed: "เสร็จสิ้น (Completed)",
                  "On Hold": "พักไว้ก่อน (On Hold)",
                };
                return (
                  <option key={st} value={st}>
                    {labels[st]}
                  </option>
                );
              })}
            </select>
            <span className="flex items-center gap-1 text-xs text-slate-500">
              <Calendar className="h-3.5 w-3.5" />
              ส่ง {formatThaiShortDate(task.dueDate)}
            </span>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-600">
                ความคืบหน้า ({doneCount}/{task.subtasks.length} Checklist)
              </span>
              <span className="font-bold text-[#1E3A8A]">{progress}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  progress === 100 ? "bg-emerald-500" : "bg-blue-600"
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
            {progress === 100 && task.status !== "Completed" && (
              <p className="mt-1 text-[11px] font-medium text-amber-700">
                Checklist ครบ 100% แล้ว — กดส่งงานในแท็บ Submission เพื่อให้ผู้สั่งงานอนุมัติปิดงาน (Completed)
              </p>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 overflow-x-auto whitespace-nowrap border-b border-slate-200 px-4 sm:px-6">
          {[
            { id: "overview", label: "รายละเอียด & Checklist", icon: CheckSquare },
            {
              id: "submissions",
              label: `ส่งงาน / ตรวจงาน (${task.submissions.length})`,
              icon: Upload,
            },
            {
              id: "discussion",
              label: `แชทในงาน (${task.comments.length})`,
              icon: MessageSquare,
            },
            { id: "history", label: `ประวัติ (${taskLogs.length})`, icon: History },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`flex items-center gap-1.5 border-b-2 px-3 py-3 text-xs font-semibold transition ${
                  active
                    ? "border-[#1E3A8A] text-[#1E3A8A]"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div>
                <h3 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                  รายละเอียดงาน
                </h3>
                <p className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                  {task.description || "—"}
                </p>
              </div>

              {task.status === "Blocked" && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
                  <div className="mb-2 flex items-center gap-2 text-xs font-bold text-rose-700">
                    <AlertOctagon className="h-4 w-4 shrink-0" />
                    <span>งานติดปัญหา (Blocked) — แจ้งสาเหตุให้หัวหน้าทีมทราบ</span>
                  </div>
                  <input
                    value={task.blockedReason ?? ""}
                    onChange={(e) =>
                      updateTaskMeta(task.id, { blockedReason: e.target.value })
                    }
                    placeholder="ระบุสาเหตุที่ติดปัญหา หรือสิ่งที่ต้องรอ..."
                    className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-rose-400"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-400">
                    เป้าหมายของงาน (Objective)
                  </label>
                  <input
                    value={task.objective ?? ""}
                    onChange={(e) =>
                      updateTaskMeta(task.id, { objective: e.target.value })
                    }
                    placeholder="ผลลัพธ์ที่ต้องการจากงานนี้..."
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#109B68]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-400">
                    ผู้ตรวจสอบ (Reviewer)
                  </label>
                  <select
                    value={task.reviewerId ?? ""}
                    onChange={(e) =>
                      updateTaskMeta(task.id, { reviewerId: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-[#109B68]"
                  >
                    <option value="">ไม่ระบุผู้ตรวจสอบ (ใช้ผู้สั่งงาน)</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.role})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    ผู้รับผิดชอบ / มอบหมายงาน ({assignees.length})
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    กดชื่อสมาชิกเพื่อมอบหมายหรือเปลี่ยนผู้รับผิดชอบ
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(task.departmentId
                    ? members.filter(
                        (m) =>
                          m.departmentIds.includes(task.departmentId) ||
                          m.primaryDepartmentId === task.departmentId ||
                          task.assigneeIds.includes(m.id)
                      )
                    : members
                  ).map((m) => {
                    const assigned = task.assigneeIds.includes(m.id);
                    const groupRole = task.departmentId
                      ? m.departmentRoles?.[task.departmentId] || m.title
                      : m.title;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          const next = assigned
                            ? task.assigneeIds.filter((id) => id !== m.id)
                            : [...task.assigneeIds, m.id];
                          updateTaskAssignees(task.id, next);
                        }}
                        className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition ${
                          assigned
                            ? "border-[#1E3A8A] bg-blue-50 text-[#1E3A8A]"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <span
                          className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white"
                          style={{ backgroundColor: m.avatarColor }}
                        >
                          {m.initials}
                        </span>
                        <span className="font-semibold">{m.name}</span>
                        {groupRole && (
                          <span className="text-[11px] text-slate-400">
                            · {groupRole}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Checklist ความคืบหน้า
                  </h3>
                  <span className="text-xs font-medium text-slate-500">
                    ติ๊กเพื่อคำนวณ % อัตโนมัติ
                  </span>
                </div>
                <div className="space-y-2">
                  {task.subtasks.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => toggleSubtask(task.id, st.id)}
                      className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                        st.done
                          ? "border-emerald-200 bg-emerald-50/50 text-slate-500 line-through"
                          : "border-slate-200 bg-white text-slate-800 hover:border-blue-300"
                      }`}
                    >
                      {st.done ? (
                        <CheckSquare className="h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <Square className="h-4 w-4 shrink-0 text-slate-400" />
                      )}
                      <span>{st.title}</span>
                    </button>
                  ))}
                </div>
                <form onSubmit={handleAddSubtask} className="mt-3 flex gap-2">
                  <input
                    value={newSubtaskTitle}
                    onChange={(e) => setNewSubtaskTitle(e.target.value)}
                    placeholder="เพิ่มรายการ Checklist ใหม่..."
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-600"
                  />
                  <button
                    type="submit"
                    className="flex items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    เพิ่ม
                  </button>
                </form>
              </div>
            </div>
          )}

          {activeTab === "submissions" && (
            <div className="space-y-6">
              {/* Submit Form */}
              <form
                onSubmit={handleSubmitWork}
                className="rounded-2xl border border-blue-100 bg-blue-50/50 p-4"
              >
                <h3 className="mb-1 flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Upload className="h-4 w-4 text-blue-600" />
                  ส่งผลงานเวอร์ชันใหม่ (Version {task.submissions.length + 1})
                </h3>
                <p className="mb-3 text-xs text-slate-600">
                  ไฟล์จะถูกบันทึกใน Central File Library และแจ้งเตือนผู้ตรวจสอบอัตโนมัติ
                </p>
                <div className="space-y-2.5">
                  <input
                    value={submitFileName}
                    onChange={(e) => setSubmitFileName(e.target.value)}
                    placeholder={`ชื่อไฟล์ เช่น ${task.code}_Poster_Final_V${
                      task.submissions.length + 1
                    }.pdf`}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs outline-none focus:border-blue-600"
                  />
                  <textarea
                    rows={2}
                    value={submitNotes}
                    onChange={(e) => setSubmitNotes(e.target.value)}
                    placeholder="สรุปสิ่งที่แก้ไขหรือรายละเอียดเพิ่มเติม..."
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs outline-none focus:border-blue-600"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                  >
                    ส่งงานเพื่อตรวจสอบ (Submit V{task.submissions.length + 1})
                  </button>
                </div>
              </form>

              {/* Revision & Submission History */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  ประวัติการส่งงานและการตรวจแก้ (Revision History)
                </h3>
                {task.submissions.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                    ยังไม่มีการส่งงานสำหรับ Task นี้
                  </div>
                ) : (
                  task.submissions.map((sub) => {
                    const submitter = members.find((m) => m.id === sub.submittedById);
                    const reviewer = members.find((m) => m.id === sub.reviewerId);
                    const resolvedCount = sub.revisionItems.filter(
                      (r) => r.resolved
                    ).length;

                    return (
                      <div
                        key={sub.id}
                        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="rounded-lg bg-slate-900 px-2.5 py-0.5 text-xs font-bold text-white">
                              Version {sub.version}
                            </span>
                            <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                              <FileText className="h-4 w-4 text-blue-600" />
                              {sub.fileName}
                            </span>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              sub.status === "Approved"
                                ? "bg-emerald-50 text-emerald-700"
                                : sub.status === "Revision Required"
                                ? "bg-rose-50 text-rose-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {sub.status}
                          </span>
                        </div>

                        <p className="mt-2 text-xs text-slate-600">{sub.notes}</p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          ส่งโดย {submitter?.name} · {sub.submittedAt}
                        </p>

                        {/* Reviewer Feedback */}
                        {sub.reviewComment && (
                          <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                              {sub.status === "Approved" ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                              ) : (
                                <AlertCircle className="h-4 w-4 text-rose-600" />
                              )}
                              <span>
                                ความคิดเห็นผู้ตรวจ ({reviewer?.name ?? "Manager"})
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-slate-700">
                              {sub.reviewComment}
                            </p>

                            {sub.revisionItems.length > 0 && (
                              <div className="mt-3 space-y-1.5">
                                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
                                  <span>รายการแก้ไข (Revision Checklist)</span>
                                  <span>
                                    {resolvedCount}/{sub.revisionItems.length} แก้ไขแล้ว
                                  </span>
                                </div>
                                {sub.revisionItems.map((ri) => (
                                  <button
                                    key={ri.id}
                                    type="button"
                                    onClick={() =>
                                      toggleRevisionItem(task.id, sub.id, ri.id)
                                    }
                                    className={`flex w-full items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs ${
                                      ri.resolved
                                        ? "border-emerald-200 bg-emerald-50 text-slate-500 line-through"
                                        : "border-slate-200 bg-white text-slate-800"
                                    }`}
                                  >
                                    {ri.resolved ? (
                                      <CheckSquare className="h-3.5 w-3.5 text-emerald-600" />
                                    ) : (
                                      <Square className="h-3.5 w-3.5 text-slate-400" />
                                    )}
                                    <span>{ri.label}</span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Reviewer Action Panel if Pending Review */}
                        {sub.status === "Pending Review" && canReview && (
                          <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                              <ShieldCheck className="h-4 w-4 text-blue-600" />
                              <span>ส่วนตรวจสอบงาน (สำหรับหัวหน้า / ผู้สั่งงาน)</span>
                            </div>
                            <input
                              value={reviewComment}
                              onChange={(e) => setReviewComment(e.target.value)}
                              placeholder="ความเห็นการตรวจงาน..."
                              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-blue-600"
                            />
                            <input
                              value={revisionItemsInput}
                              onChange={(e) => setRevisionItemsInput(e.target.value)}
                              placeholder="ถ้าส่งกลับแก้ ระบุจุดแก้ไขคั่นด้วยเครื่องหมายจุลภาค (,) เช่น เพิ่มโลโก้, ปรับฟอนต์"
                              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-blue-600"
                            />
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  reviewTaskSubmission(
                                    task.id,
                                    sub.id,
                                    "Approved",
                                    reviewComment || "อนุมัติผลงานเรียบร้อยครับ"
                                  );
                                  setReviewComment("");
                                  setRevisionItemsInput("");
                                }}
                                className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                              >
                                อนุมัติปิดงาน (Approve)
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const items = revisionItemsInput
                                    .split(",")
                                    .map((s) => s.trim())
                                    .filter(Boolean);
                                  reviewTaskSubmission(
                                    task.id,
                                    sub.id,
                                    "Revision Required",
                                    reviewComment || "กรุณาปรับแก้ไขตามรายการด้านล่างครับ",
                                    items.length
                                      ? items
                                      : ["ปรับรายละเอียดเพิ่มเติมตามความเห็น"]
                                  );
                                  setReviewComment("");
                                  setRevisionItemsInput("");
                                }}
                                className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                              >
                                ส่งกลับแก้ไข (Request Revision)
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {activeTab === "discussion" && (
            <div className="flex h-full flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3 text-xs text-blue-800">
                  บทสนทนาทั้งหมดของ <strong>{task.code}</strong> ถูกจัดเก็บไว้ในงานนี้โดยตรง ไม่ปะปนกับแชททั่วไปและไม่สูญหายแม้มีสมาชิกใหม่เข้ามา
                </div>
                {task.comments.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-400">
                    ยังไม่มีข้อความพูดคุยในงานนี้
                  </p>
                ) : (
                  task.comments.map((c) => {
                    const author = members.find((m) => m.id === c.authorId);
                    const isMe = c.authorId === currentUser.id;
                    return (
                      <div
                        key={c.id}
                        className={`flex items-start gap-2.5 ${
                          isMe ? "flex-row-reverse" : "flex-row"
                        }`}
                      >
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                          style={{ backgroundColor: author?.avatarColor ?? "#1E3A8A" }}
                        >
                          {author?.initials ?? "??"}
                        </span>
                        <div
                          className={`flex max-w-[78%] flex-col ${
                            isMe ? "items-end" : "items-start"
                          }`}
                        >
                          <div
                            className={`mb-1 flex items-center gap-2 text-[11px] ${
                              isMe ? "flex-row-reverse" : "flex-row"
                            }`}
                          >
                            <span className="font-bold text-slate-900">
                              {isMe ? "คุณ" : author?.name}
                            </span>
                            <span className="text-slate-400">{c.createdAt}</span>
                          </div>
                          <p
                            className={`rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                              isMe
                                ? "rounded-tr-sm bg-[#1E3A8A] text-white"
                                : "rounded-tl-sm border border-slate-100 bg-slate-50/90 text-slate-700"
                            }`}
                          >
                            {c.content}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleSendComment} className="flex gap-2 border-t border-slate-100 pt-3">
                <input
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="พิมพ์ความคิดเห็นหรือสอบถามในงานนี้..."
                  className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-blue-600"
                />
                <button
                  type="submit"
                  className="flex items-center gap-1.5 rounded-xl bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                >
                  <Send className="h-3.5 w-3.5" />
                  ส่ง
                </button>
              </form>
            </div>
          )}

          {activeTab === "history" && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Activity Logs (บันทึกการทำงานย้อนหลัง)
              </h3>
              {taskLogs.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  ยังไม่มีประวัติการเปลี่ยนแปลงในงานนี้
                </p>
              ) : (
                <div className="space-y-2.5">
                  {taskLogs.map((log) => {
                    const actor = members.find((m) => m.id === log.actorId);
                    return (
                      <div
                        key={log.id}
                        className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3"
                      >
                        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-900">
                              {actor?.name} · {log.action}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {log.timestamp}
                            </span>
                          </div>
                          {log.detail && (
                            <p className="mt-0.5 text-xs text-slate-600">{log.detail}</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
