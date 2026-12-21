"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckSquare,
  Copy,
  Edit3,
  FileText,
  FolderKanban,
  KeyRound,
  LogIn,
  MessageSquare,
  Plus,
  RefreshCw,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { calcTaskProgress, getStatusStyle } from "@/lib/utils";
import { TaskModal } from "@/components/TaskModal";

const CATEGORY_PRESETS = [
  "งานมหาวิทยาลัย",
  "งานบริษัท / ฝึกงาน",
  "โปรเจกต์ทีม / กิจกรรม",
  "ส่วนตัว / ทั่วไป",
];

const COLOR_PRESETS = [
  "#2563EB",
  "#4F46E5",
  "#7C3AED",
  "#059669",
  "#0F766E",
  "#D97706",
  "#DC2626",
  "#0891B2",
];

export default function WorkGroupsPage() {
  const {
    departments,
    members,
    tasks,
    files,
    channels,
    currentUser,
    addDepartment,
    updateDepartment,
    deleteDepartment,
    toggleDepartmentMember,
    joinDepartmentByCode,
    regenerateJoinCode,
  } = useWorkspace();

  const [activeDeptId, setActiveDeptId] = useState(departments[0]?.id ?? "");
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formName, setFormName] = useState("");
  const [formShort, setFormShort] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formCategory, setFormCategory] = useState("งานมหาวิทยาลัย");
  const [formColor, setFormColor] = useState("#2563EB");
  const [formMemberIds, setFormMemberIds] = useState<string[]>([]);

  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState("");
  const [joinFeedback, setJoinFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [joining, setJoining] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [showMemberPicker, setShowMemberPicker] = useState(false);

  const activeDept =
    departments.find((d) => d.id === activeDeptId) ?? departments[0] ?? null;

  const openCreateForm = () => {
    setEditingId(null);
    setFormName("");
    setFormShort("");
    setFormDesc("");
    setFormCategory("งานมหาวิทยาลัย");
    setFormColor("#2563EB");
    setFormMemberIds([currentUser.id]);
    setShowAdd(true);
  };

  const openEditForm = () => {
    if (!activeDept) return;
    const currentMemberIds = members
      .filter(
        (m) =>
          m.departmentIds.includes(activeDept.id) ||
          m.primaryDepartmentId === activeDept.id
      )
      .map((m) => m.id);
    setEditingId(activeDept.id);
    setFormName(activeDept.name);
    setFormShort(activeDept.shortName);
    setFormDesc(activeDept.description);
    setFormCategory(activeDept.category ?? "ทั่วไป");
    setFormColor(activeDept.color || "#2563EB");
    setFormMemberIds(currentMemberIds);
    setShowAdd(true);
  };

  const toggleFormMember = (uid: string) => {
    setFormMemberIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;
    if (editingId) {
      updateDepartment(editingId, {
        name: formName,
        shortName: formShort,
        description: formDesc,
        category: formCategory,
        color: formColor,
        memberIds: formMemberIds,
      });
    } else {
      const created = addDepartment(
        formName,
        formShort,
        formDesc,
        currentUser.id,
        formCategory,
        formColor,
        formMemberIds
      );
      setActiveDeptId(created.id);
    }
    setShowAdd(false);
    setEditingId(null);
  };

  const handleDelete = () => {
    if (!activeDept) return;
    const count = tasks.filter((t) => t.departmentId === activeDept.id).length;
    const ok = window.confirm(
      count > 0
        ? `กลุ่ม "${activeDept.name}" มีงานอยู่ ${count} งาน ต้องการลบกลุ่มนี้และงานทั้งหมดในกลุ่มใช่หรือไม่?`
        : `ต้องการลบกลุ่มงาน "${activeDept.name}" ใช่หรือไม่?`
    );
    if (!ok) return;
    deleteDepartment(activeDept.id);
    const next = departments.find((d) => d.id !== activeDept.id);
    if (next) setActiveDeptId(next.id);
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoining(true);
    setJoinFeedback(null);
    const res = await joinDepartmentByCode(joinCodeInput);
    setJoinFeedback(res);
    if (res.ok && res.deptId) {
      setActiveDeptId(res.deptId);
      setJoinCodeInput("");
    }
    setJoining(false);
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore clipboard permission errors
    }
  };

  if (!activeDept) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <p className="text-base font-bold text-slate-800">
          ยังไม่มีกลุ่มงานในพื้นที่ทำงาน
        </p>
        <p className="text-sm text-slate-500">
          สร้างกลุ่มงานของคุณเองหรือใช้รหัสเข้าร่วมกลุ่มกับเพื่อนและทีมงานได้ทันที
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            onClick={() => setShowJoinModal(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700"
          >
            <KeyRound className="h-4 w-4" />
            <span>เข้าร่วมกลุ่มด้วยรหัส</span>
          </button>
          <button
            onClick={openCreateForm}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1E3A8A] px-5 py-2.5 text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" />
            <span>สร้างกลุ่มงานแรก</span>
          </button>
        </div>
      </div>
    );
  }

  const deptMembers = members.filter(
    (m) =>
      m.departmentIds.includes(activeDept.id) ||
      m.primaryDepartmentId === activeDept.id
  );
  const amIMember = deptMembers.some((m) => m.id === currentUser.id);
  const deptTasks = tasks.filter((t) => t.departmentId === activeDept.id);
  const deptFiles = files.filter((f) => f.departmentId === activeDept.id);
  const deptChannel = channels.find(
    (c) => c.kind === "department" && c.departmentId === activeDept.id
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold text-blue-600">
            กลุ่มงานและทีมที่กำหนดเอง
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            สร้าง แก้ไขกลุ่ม และชวนทีมเข้าร่วมงาน
          </h1>
          <p className="text-sm text-slate-500">
            ตั้งกลุ่มสำหรับงานมหาลัย งานบริษัท หรือโปรเจกต์ทีม แชร์รหัสเข้าร่วมให้เพื่อนหรือเพิ่มสมาชิกเข้าทีมได้ทันที
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 self-start">
          <button
            onClick={() => {
              setJoinFeedback(null);
              setShowJoinModal((v) => !v);
            }}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <LogIn className="h-4 w-4 text-blue-600" />
            <span>เข้าร่วมกลุ่มด้วยรหัส</span>
          </button>
          <button
            onClick={openCreateForm}
            className="flex items-center gap-2 rounded-xl bg-[#1E3A8A] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-800"
          >
            <Plus className="h-4 w-4" />
            <span>สร้างกลุ่ม / ทีมใหม่</span>
          </button>
        </div>
      </div>

      {/* Join Group by Code Panel */}
      {showJoinModal && (
        <form
          onSubmit={handleJoinSubmit}
          className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 shadow-card"
        >
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <KeyRound className="h-4 w-4 text-emerald-700" />
              <span>เข้าร่วมกลุ่มทีมด้วยรหัสเชิญ</span>
            </h2>
            <button
              type="button"
              onClick={() => setShowJoinModal(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="text-xs text-slate-600">
            กรอกรหัสเข้าร่วมกลุ่มที่ได้รับจากเพื่อนหรือหัวหน้าทีม (เช่น{" "}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono font-bold">
              TEAM-A7K9P
            </code>
            ) เพื่อเข้าเป็นสมาชิกและเห็นงานในกลุ่มทันที
          </p>
          <div className="flex flex-wrap gap-2.5">
            <input
              required
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value)}
              placeholder="กรอกรหัสเข้าร่วมกลุ่ม เช่น TEAM-A7K9P"
              className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-mono text-sm uppercase outline-none focus:border-emerald-600"
            />
            <button
              type="submit"
              disabled={joining}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {joining ? "กำลังเข้าร่วม..." : "เข้าร่วมกลุ่ม"}
            </button>
          </div>
          {joinFeedback && (
            <p
              className={`text-xs font-semibold ${
                joinFeedback.ok ? "text-emerald-700" : "text-rose-600"
              }`}
            >
              {joinFeedback.message}
            </p>
          )}
        </form>
      )}

      {/* Create / Edit Group & Team Members Form */}
      {showAdd && (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-blue-200 bg-white p-6 shadow-card"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              {editingId ? "แก้ไขกลุ่มงาน & จัดการสมาชิกทีม" : "สร้างกลุ่มงานและเชิญสมาชิกเข้าทีม"}
            </h2>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {CATEGORY_PRESETS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFormCategory(cat)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  formCategory === cat
                    ? "border-[#1E3A8A] bg-blue-50 text-[#1E3A8A]"
                    : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-white"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <input
              required
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="ชื่อกลุ่ม เช่น วิชา CS301, ทีมฝึกงาน"
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 sm:col-span-2"
            />
            <input
              value={formShort}
              onChange={(e) => setFormShort(e.target.value)}
              placeholder="ตัวย่อ เช่น CS301"
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
            />
            <input
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              placeholder="คำอธิบายกลุ่มงาน"
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
            />
          </div>

          {/* Select Team Members */}
          <div>
            <p className="mb-2 text-xs font-bold text-slate-700">
              เลือกสมาชิกที่เข้าร่วมกลุ่มนี้ ({formMemberIds.length} คน)
            </p>
            <div className="flex flex-wrap gap-2">
              {members.map((m) => {
                const selected = formMemberIds.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleFormMember(m.id)}
                    className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      selected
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
                    <span>{m.name}</span>
                    {selected && <Check className="h-3.5 w-3.5" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600">
                สีประจำกลุ่ม:
              </span>
              {COLOR_PRESETS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setFormColor(c)}
                  className={`h-6 w-6 rounded-full border-2 transition ${
                    formColor === c
                      ? "scale-110 border-slate-900"
                      : "border-transparent"
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#1E3A8A] px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800"
              >
                {editingId ? "บันทึกการแก้ไขกลุ่ม" : "สร้างกลุ่มและเพิ่มสมาชิก"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Group Switcher Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {departments.map((d) => {
          const active = d.id === activeDept.id;
          const count = tasks.filter((t) => t.departmentId === d.id).length;
          const joined =
            currentUser.departmentIds.includes(d.id) ||
            currentUser.primaryDepartmentId === d.id;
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
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {d.category || "ทั่วไป"}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-blue-50 text-blue-700"
                  }`}
                >
                  {count} งาน
                </span>
              </div>
              <p className="mt-2.5 text-base font-bold">{d.name}</p>
              <p
                className={`mt-0.5 line-clamp-1 text-xs ${
                  active ? "text-blue-100" : "text-slate-500"
                }`}
              >
                {joined ? "เข้าร่วมแล้ว" : "ยังไม่เข้าร่วม"} · {d.description || "กลุ่มงาน"}
              </p>
            </button>
          );
        })}
      </div>

      {/* Selected Space Details */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: Info, Join Code & Team Members */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className="rounded-lg px-2.5 py-1 text-xs font-bold text-white"
                style={{ backgroundColor: activeDept.color || "#2563EB" }}
              >
                {activeDept.shortName} · {activeDept.category || "ทั่วไป"}
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={openEditForm}
                  className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>แก้ไขกลุ่ม</span>
                </button>
                {departments.length > 1 && (
                  <button
                    onClick={handleDelete}
                    title="ลบกลุ่มงาน"
                    className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            <h2 className="mt-3 flex items-center gap-2 text-lg font-bold text-slate-900">
              <FolderKanban className="h-5 w-5 text-blue-600" />
              <span>{activeDept.name}</span>
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              {activeDept.description || "พื้นที่ทำงานสำหรับจัดการงานและสื่อสารร่วมกัน"}
            </p>

            {/* Join Code Box */}
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  รหัสเชิญเพื่อนเข้าร่วมทีม
                </span>
                <button
                  type="button"
                  onClick={() => regenerateJoinCode(activeDept.id)}
                  title="สร้างรหัสใหม่"
                  className="flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-blue-700"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>เปลี่ยนรหัส</span>
                </button>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <code className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono text-sm font-bold text-[#1E3A8A]">
                  {activeDept.joinCode || `TEAM-${activeDept.shortName}`}
                </code>
                <button
                  type="button"
                  onClick={() =>
                    void handleCopyCode(
                      activeDept.joinCode || `TEAM-${activeDept.shortName}`
                    )
                  }
                  className="flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                >
                  {copiedCode ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>คัดลอกแล้ว</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>คัดลอกรหัส</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => toggleDepartmentMember(activeDept.id, currentUser.id)}
                className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  amIMember
                    ? "border border-slate-200 bg-slate-100 text-slate-700 hover:bg-rose-50 hover:text-rose-700"
                    : "bg-emerald-600 text-white hover:bg-emerald-700"
                }`}
              >
                {amIMember ? (
                  <>
                    <UserMinus className="h-3.5 w-3.5" />
                    <span>อยู่ในกลุ่มแล้ว (คลิกเพื่อออก)</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>เข้าร่วมกลุ่มนี้</span>
                  </>
                )}
              </button>

              {deptChannel && (
                <Link
                  href={`/chat?channel=${deptChannel.id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>ห้องแชท #{deptChannel.name}</span>
                </Link>
              )}
            </div>
          </div>

          {/* Team Members Management */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Users className="h-4 w-4 text-blue-600" />
                สมาชิกในทีม ({deptMembers.length})
              </h3>
              <button
                type="button"
                onClick={() => setShowMemberPicker((v) => !v)}
                className="flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>{showMemberPicker ? "เสร็จสิ้น" : "เพิ่ม / ลบสมาชิก"}</span>
              </button>
            </div>

            {showMemberPicker && (
              <div className="mb-3 space-y-1.5 rounded-xl border border-blue-100 bg-blue-50/50 p-3">
                <p className="text-xs font-semibold text-slate-700">
                  เลือกผู้ใช้งานในระบบเพื่อเพิ่มเข้าทีม:
                </p>
                {members.map((m) => {
                  const inGroup =
                    m.departmentIds.includes(activeDept.id) ||
                    m.primaryDepartmentId === activeDept.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleDepartmentMember(activeDept.id, m.id)}
                      className="flex w-full items-center justify-between rounded-lg bg-white px-2.5 py-1.5 text-left text-xs hover:bg-slate-50"
                    >
                      <span className="font-semibold text-slate-800">
                        {m.name} ({m.email})
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 text-xs font-bold ${
                          inGroup
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {inGroup ? "อยู่ในทีม" : "+ เพิ่ม"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {deptMembers.length === 0 ? (
              <p className="text-xs text-slate-400">
                ยังไม่มีสมาชิกในกลุ่มนี้ กด &quot;เข้าร่วมกลุ่มนี้&quot; หรือแชร์รหัสเชิญให้เพื่อนร่วมทีมได้เลย
              </p>
            ) : (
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
                        <p className="text-xs text-slate-500">{m.title}</p>
                      </div>
                    </div>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                      {m.role}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 2 cols: Tasks & Files */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900">
              <CheckSquare className="h-4 w-4 text-blue-600" />
              งานในกลุ่ม {activeDept.name} ({deptTasks.length})
            </h3>
            {deptTasks.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-400">
                ยังไม่มีงานในกลุ่มนี้
              </p>
            ) : (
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
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${st.bg} ${st.text}`}
                      >
                        {task.status}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900">
              <FileText className="h-4 w-4 text-emerald-600" />
              ไฟล์และเอกสารในกลุ่ม ({deptFiles.length})
            </h3>
            {deptFiles.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-sm text-slate-400">
                ยังไม่มีไฟล์ในกลุ่มนี้
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {deptFiles.map((f) => (
                  <Link
                    key={f.id}
                    href="/files"
                    className="rounded-xl border border-slate-200 p-3.5 transition hover:border-blue-300"
                  >
                    <p className="text-sm font-bold text-slate-900">{f.name}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      V{f.currentVersion} · {f.size} · อัปเดต {f.uploadedAt}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <TaskModal taskId={selectedTaskId} onClose={() => setSelectedTaskId(null)} />
    </div>
  );
}
