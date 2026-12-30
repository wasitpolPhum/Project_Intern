"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Edit3,
  FileText,
  FolderOpen,
  History,
  KeyRound,
  ListTodo,
  LogIn,
  MessageSquare,
  MoreHorizontal,
  Paperclip,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Send,
  Star,
  Trash2,
  Upload,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import {
  downloadFromStorage,
  uploadBinaryToStorageDetailed,
} from "@/lib/supabaseService";
import {
  calcTaskProgress,
  formatThaiShortDate,
  getDefaultDueDateIso,
  getStatusStyle,
  parseThaiRelativeDate,
} from "@/lib/utils";
import { TaskModal } from "@/components/TaskModal";
import { CreateTaskModal } from "@/components/CreateTaskModal";
import { ChatAttachment, ChatMessage, TaskStatus, WorkspaceFile } from "@/types/workspace";

const CATEGORY_PRESETS = [
  "กลุ่มงานวิชา",
  "งานมหาวิทยาลัย",
  "งานบริษัท / ฝึกงาน",
  "โปรเจกต์ทีม / กิจกรรม",
  "ส่วนตัว / ทั่วไป",
];

const COLOR_PRESETS = [
  "#4F86F7",
  "#2563EB",
  "#4F46E5",
  "#7C3AED",
  "#059669",
  "#0F766E",
  "#D97706",
  "#DC2626",
];

const NEXT_STATUS_ACTION: Record<
  TaskStatus,
  { label: string; next: TaskStatus } | null
> = {
  "To Do": { label: "เริ่มทำงาน", next: "In Progress" },
  "In Progress": { label: "ส่งตรวจงาน", next: "Pending Review" },
  "Revision Required": { label: "ส่งแก้แล้ว", next: "Pending Review" },
  Blocked: { label: "แก้ไขแล้ว", next: "In Progress" },
  "Pending Review": { label: "ปิดงานเสร็จ", next: "Completed" },
  "On Hold": { label: "กลับมาทำต่อ", next: "In Progress" },
  Completed: null,
};

function EmptyTasksIllustration() {
  return (
    <svg
      viewBox="0 0 96 96"
      fill="none"
      className="mx-auto h-20 w-20"
      aria-hidden="true"
    >
      <rect
        x="24"
        y="18"
        width="44"
        height="58"
        rx="8"
        fill="#E2E8F0"
        stroke="#64748B"
        strokeWidth="2.5"
      />
      <rect
        x="36"
        y="12"
        width="20"
        height="10"
        rx="4"
        fill="#CBD5E1"
        stroke="#64748B"
        strokeWidth="2.5"
      />
      <path
        d="M33 36L37 40L44 33"
        stroke="#3B82F6"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="49"
        y1="37"
        x2="59"
        y2="37"
        stroke="#64748B"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M33 49L37 53L44 46"
        stroke="#3B82F6"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="49"
        y1="50"
        x2="59"
        y2="50"
        stroke="#64748B"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M33 62L37 66L44 59"
        stroke="#3B82F6"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="49"
        y1="63"
        x2="59"
        y2="63"
        stroke="#64748B"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M77 24L83 20M78 32L86 32"
        stroke="#3B82F6"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function EmptyFolderIllustration() {
  return (
    <svg
      viewBox="0 0 96 96"
      fill="none"
      className="mx-auto h-20 w-20"
      aria-hidden="true"
    >
      <path
        d="M18 30C18 25.5817 21.5817 22 26 22H40L46 29H70C74.4183 29 78 32.5817 78 37V66C78 70.4183 74.4183 74 70 74H26C21.5817 74 18 70.4183 18 66V30Z"
        fill="#BFDBFE"
        stroke="#64748B"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M18 40C18 36.6863 20.6863 34 24 34H72C75.3137 34 78 36.6863 78 40V66C78 70.4183 74.4183 74 70 74H26C21.5817 74 18 70.4183 18 66V40Z"
        fill="#93C5FD"
        stroke="#64748B"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M79 25L85 21M80 33L88 33"
        stroke="#3B82F6"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function WorkGroupsPageInner() {
  const searchParams = useSearchParams();
  const {
    departments,
    members,
    tasks,
    files,
    channels,
    messages,
    currentUser,
    addDepartment,
    updateDepartment,
    deleteDepartment,
    toggleDepartmentMember,
    addGroupRole,
    removeGroupRole,
    setMemberGroupRole,
    joinDepartmentByCode,
    regenerateJoinCode,
    updateTaskStatus,
    updateTaskAssignees,
    uploadFile,
    uploadFileVersion,
    ensureDepartmentChannel,
    sendMessage,
    togglePinMessage,
  } = useWorkspace();

  const [activeDeptId, setActiveDeptId] = useState(departments[0]?.id ?? "");
  const [viewMode, setViewMode] = useState<"hub" | "directory">("hub");
  const [activeTab, setActiveTab] = useState<"tasks" | "chat" | "files">("tasks");
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);

  // Panels & Modals
  const [showGroupSearch, setShowGroupSearch] = useState(false);
  const [groupSearch, setGroupSearch] = useState("");
  const [showMembersPanel, setShowMembersPanel] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [taskFromMsg, setTaskFromMsg] = useState<ChatMessage | null>(null);
  const [delegateAssigneeIds, setDelegateAssigneeIds] = useState<string[] | undefined>(
    undefined
  );
  const [newRoleInput, setNewRoleInput] = useState("");
  const [assigningTaskId, setAssigningTaskId] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);

  // Create / Edit Group modal
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState("");
  const [formShort, setFormShort] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formCategory, setFormCategory] = useState("กลุ่มงานวิชา");
  const [formColor, setFormColor] = useState("#4F86F7");
  const [formMemberIds, setFormMemberIds] = useState<string[]>([]);

  // Join by code modal
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState("");
  const [joinFeedback, setJoinFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [joining, setJoining] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Quick Upload File state
  const [selectedRealFile, setSelectedRealFile] = useState<File | null>(null);
  const [fileNameInput, setFileNameInput] = useState("");
  const [fileTypeInput, setFileTypeInput] =
    useState<WorkspaceFile["fileType"]>("pdf");
  const [fileDescInput, setFileDescInput] = useState("");
  const [uploadingFile, setUploadingFile] = useState(false);

  // Inline Group Chat state
  const [chatDraft, setChatDraft] = useState("");
  const [chatFile, setChatFile] = useState<File | null>(null);
  const [sendingChat, setSendingChat] = useState(false);
  const chatFileInputRef = useRef<HTMLInputElement | null>(null);
  const modalFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("workspace_fav_groups");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setFavoriteIds(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    const groupParam = searchParams.get("group");
    if (groupParam && departments.some((d) => d.id === groupParam)) {
      setActiveDeptId(groupParam);
      setViewMode("hub");
    }
    if (searchParams.get("create") === "1") {
      setEditingId(null);
      setFormName("");
      setFormShort("");
      setFormDesc("");
      setShowAdd(true);
    }
  }, [searchParams, departments]);

  useEffect(() => {
    if ((!activeDeptId || !departments.some((d) => d.id === activeDeptId)) && departments[0]) {
      setActiveDeptId(departments[0].id);
    }
  }, [departments, activeDeptId]);

  const activeDept =
    departments.find((d) => d.id === activeDeptId) ?? departments[0] ?? null;

  useEffect(() => {
    if (!activeDept) return;
    const hasChannel = channels.some(
      (c) => c.kind === "department" && c.departmentId === activeDept.id
    );
    if (!hasChannel) {
      void ensureDepartmentChannel(activeDept.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDept?.id, channels.length]);

  const toggleFavorite = (deptId: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(deptId)
        ? prev.filter((id) => id !== deptId)
        : [...prev, deptId];
      try {
        localStorage.setItem("workspace_fav_groups", JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const openCreateForm = () => {
    setEditingId(null);
    setFormName("");
    setFormShort("");
    setFormDesc("");
    setFormCategory("กลุ่มงานวิชา");
    setFormColor("#4F86F7");
    setFormMemberIds([currentUser.id]);
    setShowMoreMenu(false);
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
    setFormColor(activeDept.color || "#4F86F7");
    setFormMemberIds(currentMemberIds);
    setShowMoreMenu(false);
    setShowAdd(true);
  };

  const toggleFormMember = (uid: string) => {
    setFormMemberIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleSaveGroup = (e: React.FormEvent) => {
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
      setViewMode("hub");
    }
    setShowAdd(false);
    setEditingId(null);
  };

  const handleDeleteGroup = () => {
    if (!activeDept) return;
    setShowMoreMenu(false);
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
      setViewMode("hub");
      setShowJoinModal(false);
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

  const handleUploadGroupFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDept) return;
    const resolvedName = fileNameInput.trim() || selectedRealFile?.name || "";
    if (!resolvedName) return;

    setUploadingFile(true);
    let storagePath: string | undefined;
    let sizeLabel: string | undefined;
    let resolvedType = fileTypeInput;

    if (selectedRealFile) {
      const uploaded = await uploadBinaryToStorageDetailed(
        selectedRealFile,
        `groups/${activeDept.id}`
      );
      if (!uploaded.ok) {
        window.alert(uploaded.error);
        setUploadingFile(false);
        return;
      }
      storagePath = uploaded.storagePath;
      sizeLabel = uploaded.sizeLabel;
      resolvedType = uploaded.fileType;
    }

    uploadFile(
      resolvedName,
      activeDept.name,
      resolvedType,
      activeDept.id,
      fileDescInput.trim() || `ไฟล์ในกลุ่ม ${activeDept.name}`,
      undefined,
      { storagePath, sizeLabel }
    );
    setSelectedRealFile(null);
    setFileNameInput("");
    setFileDescInput("");
    setUploadingFile(false);
    setUploadOpen(false);
  };

  const q = groupSearch.trim().toLowerCase();

  const deptMembers = useMemo(() => {
    if (!activeDept) return [];
    return members.filter(
      (m) =>
        m.departmentIds.includes(activeDept.id) ||
        m.primaryDepartmentId === activeDept.id
    );
  }, [activeDept, members]);

  const deptTasks = useMemo(() => {
    if (!activeDept) return [];
    return tasks.filter((t) => {
      if (t.departmentId !== activeDept.id) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
      );
    });
  }, [activeDept, tasks, q]);

  const deptFiles = useMemo(() => {
    if (!activeDept) return [];
    return files.filter((f) => {
      if (f.departmentId !== activeDept.id) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q)
      );
    });
  }, [activeDept, files, q]);

  const deptChannel = useMemo(() => {
    if (!activeDept) return null;
    return (
      channels.find(
        (c) => c.kind === "department" && c.departmentId === activeDept.id
      ) ?? null
    );
  }, [activeDept, channels]);

  const deptMessages = useMemo(() => {
    if (!deptChannel) return [];
    return messages.filter((m) => {
      if (m.channelId !== deptChannel.id) return false;
      if (!q) return true;
      return m.content.toLowerCase().includes(q);
    });
  }, [deptChannel, messages, q]);

  const handleSendGroupChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDept) return;
    if (!chatDraft.trim() && !chatFile) return;

    setSendingChat(true);
    const channel =
      deptChannel ?? (await ensureDepartmentChannel(activeDept.id));
    if (!channel) {
      setSendingChat(false);
      return;
    }

    let attachment: ChatAttachment | undefined;
    if (chatFile) {
      const uploaded = await uploadBinaryToStorageDetailed(
        chatFile,
        `chat/${activeDept.id}`
      );
      if (!uploaded.ok) {
        window.alert(uploaded.error);
        setSendingChat(false);
        return;
      }
      const lower = chatFile.name.toLowerCase();
      const attType: ChatAttachment["type"] = lower.endsWith(".xlsx") ||
        lower.endsWith(".xls")
        ? "xls"
        : lower.endsWith(".docx") || lower.endsWith(".doc")
        ? "doc"
        : lower.endsWith(".pptx") || lower.endsWith(".ppt")
        ? "ppt"
        : lower.endsWith(".png") ||
          lower.endsWith(".jpg") ||
          lower.endsWith(".jpeg") ||
          lower.endsWith(".webp")
        ? "img"
        : "pdf";

      attachment = {
        name: chatFile.name,
        size: uploaded.sizeLabel,
        type: attType,
        storagePath: uploaded.storagePath,
      };
    }

    sendMessage(channel.id, chatDraft, attachment);
    setChatDraft("");
    setChatFile(null);
    if (chatFileInputRef.current) chatFileInputRef.current.value = "";
    setSendingChat(false);
  };

  // Shared Create/Edit & Join Modals
  const renderModals = () => (
    <>
      {/* Create / Edit Group Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveGroup}
            className="w-full max-w-xl space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                {editingId ? "แก้ไขข้อมูลกลุ่มงาน" : "สร้างกลุ่มงานใหม่"}
              </h2>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                ประเภทกลุ่มงาน
              </label>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORY_PRESETS.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFormCategory(cat)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      formCategory === cat
                        ? "border-[#109B68] bg-blue-50 text-[#0D875A]"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-white"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  ชื่อกลุ่ม *
                </label>
                <input
                  required
                  autoFocus
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="เช่น DX 210, ทีมการตลาด"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#109B68]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  ตัวย่อ
                </label>
                <input
                  maxLength={5}
                  value={formShort}
                  onChange={(e) => setFormShort(e.target.value)}
                  placeholder="DX210"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm uppercase outline-none focus:border-[#109B68]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                คำอธิบายกลุ่ม (ไม่บังคับ)
              </label>
              <input
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                placeholder="รายละเอียดหรือเป้าหมายของกลุ่มนี้"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#109B68]"
              />
            </div>

            {members.length > 1 && (
              <div>
                <p className="mb-1.5 text-xs font-bold text-slate-700">
                  สมาชิกในกลุ่ม ({formMemberIds.length} คน)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {members.map((m) => {
                    const selected = formMemberIds.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleFormMember(m.id)}
                        className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                          selected
                            ? "border-[#109B68] bg-blue-50 text-[#0D875A]"
                            : "border-slate-200 bg-white text-slate-600"
                        }`}
                      >
                        <span>{m.name}</span>
                        {selected && <Check className="h-3 w-3" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">สีกลุ่ม:</span>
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
                  className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-[#109B68] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0D875A]"
                >
                  {editingId ? "บันทึกการแก้ไข" : "สร้างกลุ่ม"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Join Group by Code Modal */}
      {showJoinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleJoinSubmit}
            className="w-full max-w-md space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <KeyRound className="h-4 w-4 text-[#0D875A]" />
                <span>เข้าร่วมกลุ่มด้วยรหัสเชิญ</span>
              </h2>
              <button
                type="button"
                onClick={() => setShowJoinModal(false)}
                className="rounded-xl p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              กรอกรหัสเชิญ (เช่น TEAM-A7K9P) ที่ได้รับจากผู้สร้างกลุ่มเพื่อเข้าร่วมงานและแชทของกลุ่มนี้
            </p>
            <input
              required
              autoFocus
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value)}
              placeholder="กรอกรหัสเชิญ เช่น TEAM-A7K9P"
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 font-mono text-sm uppercase outline-none focus:border-[#109B68]"
            />
            {joinFeedback && (
              <p
                className={`text-xs font-semibold ${
                  joinFeedback.ok ? "text-emerald-700" : "text-rose-600"
                }`}
              >
                {joinFeedback.message}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowJoinModal(false)}
                className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
              >
                ปิด
              </button>
              <button
                type="submit"
                disabled={joining}
                className="rounded-full bg-[#109B68] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0D875A] disabled:opacity-60"
              >
                {joining ? "กำลังตรวจสอบ..." : "เข้าร่วมกลุ่ม"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Upload File to Group Modal */}
      {uploadOpen && activeDept && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleUploadGroupFile}
            className="w-full max-w-md space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Upload className="h-4 w-4 text-emerald-600" />
                <span>อัปโหลดไฟล์เข้ากลุ่ม {activeDept.name}</span>
              </h2>
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                className="rounded-xl p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                เลือกไฟล์จากเครื่อง (PDF, รูปภาพ, Word, Excel, ZIP ฯลฯ)
              </label>
              <input
                ref={modalFileInputRef}
                type="file"
                onChange={(e) => {
                  const picked = e.target.files?.[0] ?? null;
                  setSelectedRealFile(picked);
                  if (picked && !fileNameInput.trim()) {
                    setFileNameInput(picked.name);
                  }
                }}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => modalFileInputRef.current?.click()}
                className="flex w-full flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-4 py-5 text-center transition hover:border-blue-400 hover:bg-blue-50/40"
              >
                <Upload className="h-5 w-5 text-blue-600" />
                <span className="text-xs font-bold text-slate-800">
                  {selectedRealFile
                    ? `เลือกแล้ว: ${selectedRealFile.name}`
                    : "คลิกเพื่อเลือกไฟล์จากเครื่องหรือ iPad / มือถือ"}
                </span>
                <span className="text-[11px] text-slate-400">
                  อัปโหลดขึ้น Supabase Storage ให้ทุกคนในกลุ่มดาวน์โหลดได้
                </span>
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                ชื่อไฟล์ *
              </label>
              <input
                required
                value={fileNameInput}
                onChange={(e) => setFileNameInput(e.target.value)}
                placeholder="เช่น Project_Presentation_V1.pdf"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#109B68]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                ประเภทไฟล์
              </label>
              <select
                value={fileTypeInput}
                onChange={(e) =>
                  setFileTypeInput(e.target.value as WorkspaceFile["fileType"])
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none"
              >
                <option value="pdf">PDF (.pdf)</option>
                <option value="docx">Word (.docx)</option>
                <option value="xlsx">Excel (.xlsx)</option>
                <option value="png">Image (.png)</option>
                <option value="figma">Design (.fig)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                คำอธิบายไฟล์ (ไม่บังคับ)
              </label>
              <input
                value={fileDescInput}
                onChange={(e) => setFileDescInput(e.target.value)}
                placeholder="โน้ตสั้นๆ เกี่ยวกับไฟล์นี้"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#109B68]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setUploadOpen(false);
                  setSelectedRealFile(null);
                }}
                className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={uploadingFile}
                className="rounded-full bg-[#109B68] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0D875A] disabled:opacity-60"
              >
                {uploadingFile ? "กำลังอัปโหลด..." : "อัปโหลดไฟล์"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );

  // Empty State (No Groups yet)
  if (!activeDept) {
    return (
      <div className="mx-auto max-w-4xl space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-card sm:p-12">
          <EmptyFolderIllustration />
          <h1 className="mt-4 text-xl font-bold text-slate-900">
            ยังไม่มีกลุ่มงานในพื้นที่ของคุณ
          </h1>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
            สร้างกลุ่มงานสำหรับวิชาเรียน ทีมบริษัท หรือโปรเจกต์ของคุณเอง หรือใช้รหัสเชิญเข้าร่วมกลุ่มกับทีมได้เลย
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              onClick={() => {
                setJoinFeedback(null);
                setShowJoinModal(true);
              }}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <KeyRound className="h-4 w-4" />
              <span>เข้าร่วมด้วยรหัสกลุ่ม</span>
            </button>
            <button
              onClick={openCreateForm}
              className="inline-flex items-center gap-2 rounded-full bg-[#109B68] px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#0D875A]"
            >
              <Plus className="h-4 w-4" />
              <span>สร้างกลุ่มแรก</span>
            </button>
          </div>
        </div>
        {renderModals()}
      </div>
    );
  }

  // Group Directory View (Triggered by clicking "<" back chevron or switching groups)
  if (viewMode === "directory") {
    return (
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:flex-row sm:items-center">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              กลุ่มงานและทีมของคุณ ({departments.length})
            </h1>
            <p className="text-sm text-slate-500">
              เลือกกลุ่มที่ต้องการเปิดดู หรือสร้างกลุ่มใหม่และเข้าร่วมด้วยรหัสเชิญ
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => {
                setJoinFeedback(null);
                setShowJoinModal(true);
              }}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <LogIn className="h-4 w-4 text-blue-600" />
              <span>เข้าร่วมด้วยรหัส</span>
            </button>
            <button
              onClick={openCreateForm}
              className="inline-flex items-center gap-2 rounded-full bg-[#109B68] px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#0D875A]"
            >
              <Plus className="h-4 w-4" />
              <span>สร้างกลุ่มใหม่</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {departments.map((d) => {
            const countTasks = tasks.filter((t) => t.departmentId === d.id).length;
            const countFiles = files.filter((f) => f.departmentId === d.id).length;
            const countMembers = members.filter(
              (m) =>
                m.departmentIds.includes(d.id) ||
                m.primaryDepartmentId === d.id
            ).length;
            const isFav = favoriteIds.includes(d.id);
            const initialLetter = d.name.trim().slice(0, 1).toUpperCase() || "G";
            return (
              <div
                key={d.id}
                onClick={() => {
                  setActiveDeptId(d.id);
                  setViewMode("hub");
                }}
                className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition hover:border-blue-300 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-base font-bold text-white shadow-xs"
                      style={{ backgroundColor: d.color || "#4F86F7" }}
                    >
                      {initialLetter}
                    </span>
                    <div>
                      <p className="text-base font-bold text-slate-900 group-hover:text-[#0D875A]">
                        {d.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {countMembers} สมาชิก · {d.category || "กลุ่มงาน"}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(d.id);
                    }}
                    className="rounded-lg p-1 text-slate-300 hover:bg-slate-50"
                  >
                    <Star
                      className={`h-4 w-4 ${
                        isFav ? "fill-amber-400 text-amber-400" : "text-slate-300"
                      }`}
                    />
                  </button>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <div className="flex items-center gap-3">
                    <span>{countTasks} งาน</span>
                    <span>{countFiles} ไฟล์</span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#0D875A]">
                    เปิดกลุ่ม <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {renderModals()}
      </div>
    );
  }

  // Main Group Workspace Hub View (Exact layout from screenshot)
  const initialLetter = activeDept.name.trim().slice(0, 1).toUpperCase() || "G";
  const isFav = favoriteIds.includes(activeDept.id);
  const joinCode = activeDept.joinCode || `TEAM-${activeDept.shortName}`;

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Top Group Header Card */}
      <div className="rounded-2xl border border-slate-200/90 bg-white px-4 py-3.5 shadow-card sm:px-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Left: Back Chevron + Circular Avatar + Name + Star + Subtitle */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setViewMode("directory")}
              title="ดูกลุ่มทั้งหมด / สลับกลุ่ม"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg font-bold text-white shadow-xs"
              style={{ backgroundColor: activeDept.color || "#4F86F7" }}
            >
              {initialLetter}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="truncate text-lg font-bold text-slate-900 sm:text-xl">
                  {activeDept.name}
                </h1>
                <button
                  type="button"
                  onClick={() => toggleFavorite(activeDept.id)}
                  title={isFav ? "นำออกจากกลุ่มโปรด" : "ปักดาวกลุ่มโปรด"}
                  className="rounded-lg p-1 transition hover:bg-slate-100"
                >
                  <Star
                    className={`h-4 w-4 ${
                      isFav
                        ? "fill-amber-400 text-amber-400"
                        : "text-slate-300 hover:text-amber-400"
                    }`}
                  />
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowMembersPanel((v) => !v)}
                className="flex items-center gap-1.5 text-left text-xs text-slate-500 transition hover:text-[#0D875A]"
              >
                <span>
                  {deptMembers.length} สมาชิก · {activeDept.category || "กลุ่มงาน"}
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                  ตำแหน่ง & มอบหมายงาน
                </span>
              </button>
            </div>
          </div>

          {/* Center: Segmented Pill Switcher (แชท | ไฟล์ | งานในกลุ่ม) */}
          <div className="flex items-center justify-center">
            <div className="inline-flex rounded-full bg-slate-100 p-1">
              {[
                { id: "chat", label: "แชท", icon: MessageSquare },
                { id: "files", label: "ไฟล์", icon: FolderOpen },
                { id: "tasks", label: "งานในกลุ่ม", icon: CheckSquare },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as typeof activeTab)}
                    className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition sm:px-5 sm:text-sm ${
                      active
                        ? "bg-[#109B68] text-white shadow-sm"
                        : "text-slate-700 hover:text-slate-900"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Search, Add/Manage Members, More (...) */}
          <div className="relative flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setShowGroupSearch((v) => !v)}
              title="ค้นหาในกลุ่มนี้"
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
                showGroupSearch
                  ? "bg-blue-50 text-[#0D875A]"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Search className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setShowMembersPanel((v) => !v)}
              title="สมาชิกและรหัสเชิญเข้ากลุ่ม"
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
                showMembersPanel
                  ? "bg-blue-50 text-[#0D875A]"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <UserPlus className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setShowMoreMenu((v) => !v)}
              title="จัดการกลุ่มเพิ่มเติม"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100"
            >
              <MoreHorizontal className="h-5 w-5" />
            </button>

            {showMoreMenu && (
              <div className="absolute right-0 top-11 z-30 w-56 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
                <button
                  type="button"
                  onClick={openEditForm}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Edit3 className="h-3.5 w-3.5 text-blue-600" />
                  <span>แก้ไขข้อมูลกลุ่ม</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void handleCopyCode(joinCode);
                    setShowMoreMenu(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Copy className="h-3.5 w-3.5 text-emerald-600" />
                  <span>คัดลอกรหัสเชิญ ({joinCode})</span>
                </button>
                <button
                  type="button"
                  onClick={openCreateForm}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Plus className="h-3.5 w-3.5 text-[#0D875A]" />
                  <span>สร้างกลุ่มใหม่</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setJoinFeedback(null);
                    setShowMoreMenu(false);
                    setShowJoinModal(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <KeyRound className="h-3.5 w-3.5 text-amber-600" />
                  <span>เข้าร่วมกลุ่มด้วยรหัส</span>
                </button>
                <div className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  onClick={handleDeleteGroup}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>ลบกลุ่มนี้</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Inline Group Search Bar */}
        {showGroupSearch && (
          <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3">
            <Search className="h-4 w-4 text-slate-400" />
            <input
              autoFocus
              value={groupSearch}
              onChange={(e) => setGroupSearch(e.target.value)}
              placeholder={`ค้นหางาน ไฟล์ หรือแชทในกลุ่ม ${activeDept.name}...`}
              className="flex-1 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
            />
            {groupSearch && (
              <button
                type="button"
                onClick={() => setGroupSearch("")}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                ล้างคำค้นหา
              </button>
            )}
          </div>
        )}
      </div>

      {/* Expandable Members, Positions & Invite Code Panel (Triggered by UserPlus icon) */}
      {showMembersPanel && (
        <div className="space-y-4 rounded-2xl border border-blue-200 bg-white p-5 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Users className="h-4 w-4 text-blue-600" />
                <span>
                  สมาชิก ตำแหน่ง และรหัสเชิญกลุ่ม {activeDept.name} ({deptMembers.length})
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                เพิ่มตำแหน่งในกลุ่ม กำหนดตำแหน่งให้สมาชิกแต่ละคน หรือกดปุ่มมอบหมายงานให้ทำได้ทันที
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <code className="rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 font-mono text-xs font-bold text-[#0D875A]">
                {joinCode}
              </code>
              <button
                type="button"
                onClick={() => void handleCopyCode(joinCode)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#109B68] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0D875A]"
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
              <button
                type="button"
                onClick={() => regenerateJoinCode(activeDept.id)}
                title="สุ่มรหัสเชิญใหม่"
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <RefreshCw className="h-3 w-3" />
                <span>เปลี่ยนรหัส</span>
              </button>
              <button
                type="button"
                onClick={() => setShowMembersPanel(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Custom Group Positions Manager */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  ตำแหน่งภายในกลุ่มนี้
                </p>
                <p className="text-[11px] text-slate-500">
                  เพิ่มตำแหน่งที่ต้องการใช้ในกลุ่ม เช่น ฝ่ายออกแบบ, คนทำสไลด์, Dev, ตรวจเอกสาร
                </p>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newRoleInput.trim()) return;
                  addGroupRole(activeDept.id, newRoleInput);
                  setNewRoleInput("");
                }}
                className="flex items-center gap-2"
              >
                <input
                  value={newRoleInput}
                  onChange={(e) => setNewRoleInput(e.target.value)}
                  placeholder="ชื่อตำแหน่งใหม่..."
                  className="w-40 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs outline-none focus:border-[#109B68] sm:w-48"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-full bg-[#109B68] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0D875A]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>เพิ่มตำแหน่ง</span>
                </button>
              </form>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {(activeDept.customRoles ?? [
                "หัวหน้ากลุ่ม",
                "ผู้ประสานงาน",
                "ผู้รับผิดชอบงาน",
                "สมาชิก",
              ]).map((roleLabel) => (
                <span
                  key={roleLabel}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700"
                >
                  <span>{roleLabel}</span>
                  {(activeDept.customRoles?.length ?? 4) > 1 && (
                    <button
                      type="button"
                      onClick={() => removeGroupRole(activeDept.id, roleLabel)}
                      title="ลบตำแหน่งนี้"
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </span>
              ))}
            </div>
          </div>

          {/* Members List with Role Selector + Direct Delegate Task */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {members.map((m) => {
              const inGroup =
                m.departmentIds.includes(activeDept.id) ||
                m.primaryDepartmentId === activeDept.id;
              const currentGroupRole =
                m.departmentRoles?.[activeDept.id] ||
                (activeDept.headId === m.id ? "หัวหน้ากลุ่ม" : "สมาชิก");
              const roleChoices = Array.from(
                new Set([
                  ...(activeDept.customRoles ?? [
                    "หัวหน้ากลุ่ม",
                    "ผู้ประสานงาน",
                    "ผู้รับผิดชอบงาน",
                    "สมาชิก",
                  ]),
                  currentGroupRole,
                ])
              );
              return (
                <div
                  key={m.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/50 p-3.5 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                      style={{ backgroundColor: m.avatarColor }}
                    >
                      {m.initials}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-900">
                        {m.name}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">
                        {inGroup ? currentGroupRole : m.title || m.role}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {inGroup && (
                      <>
                        <select
                          value={currentGroupRole}
                          onChange={(e) =>
                            setMemberGroupRole(
                              activeDept.id,
                              m.id,
                              e.target.value
                            )
                          }
                          aria-label={`ตำแหน่งของ ${m.name}`}
                          className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 outline-none focus:border-[#109B68]"
                        >
                          {roleChoices.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => {
                            setDelegateAssigneeIds([m.id]);
                            setCreateTaskOpen(true);
                          }}
                          className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-[#0D875A] transition hover:bg-[#109B68] hover:text-white"
                        >
                          <Plus className="h-3 w-3" />
                          <span>มอบหมายงาน</span>
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => toggleDepartmentMember(activeDept.id, m.id)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                        inGroup
                          ? "border border-slate-200 bg-white text-slate-600 hover:border-rose-200 hover:text-rose-600"
                          : "bg-[#109B68] text-white hover:bg-[#0D875A]"
                      }`}
                    >
                      {inGroup ? (
                        <>
                          <UserMinus className="h-3 w-3" />
                          <span>ออก</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-3 w-3" />
                          <span>เพิ่มเข้ากลุ่ม</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Quick Group Pills (when user has multiple groups, switch in 1 tap) */}
      {departments.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {departments.map((d) => {
            const active = d.id === activeDept.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => setActiveDeptId(d.id)}
                className={`flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-[#109B68] text-white shadow-xs"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: active ? "#FFFFFF" : d.color || "#4F86F7",
                  }}
                />
                <span>{d.name}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* TAB 1 (DEFAULT): TASKS + FILES CARDS STACKED (Exact Screenshot Structure) */}
      {activeTab === "tasks" && (
        <div className="space-y-5">
          {/* Card 1: Tasks in Group */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckSquare className="h-5 w-5 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                  งานในกลุ่ม {activeDept.name} ({deptTasks.length})
                </h2>
              </div>

              <div className="flex items-center gap-2">
                {deptTasks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setDelegateAssigneeIds(undefined);
                      setCreateTaskOpen(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-[#109B68] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0D875A]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>สร้างและมอบหมายงาน</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveTab("chat")}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  <MessageSquare className="h-3.5 w-3.5 text-blue-600" />
                  <span>ไปที่แชท</span>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                </button>
              </div>
            </div>

            {deptTasks.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/40 px-4 py-10 text-center">
                <EmptyTasksIllustration />
                <p className="mt-3 text-base font-bold text-slate-900">
                  ยังไม่มีงานในกลุ่มนี้
                </p>
                <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                  เริ่มสร้างงานใหม่เพื่อให้ทีมของคุณเริ่มทำงานกันได้เลย!
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setDelegateAssigneeIds(undefined);
                    setCreateTaskOpen(true);
                  }}
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#109B68] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0D875A]"
                >
                  <Plus className="h-4 w-4" />
                  <span>สร้างงานใหม่</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {deptTasks.map((task) => {
                  const st = getStatusStyle(task.status);
                  const progress = calcTaskProgress(task.subtasks);
                  const nextAct = NEXT_STATUS_ACTION[task.status];
                  const taskAssignees = members.filter((m) =>
                    task.assigneeIds.includes(m.id)
                  );
                  const creator = members.find((m) => m.id === task.createdById);
                  const isPickingAssignees = assigningTaskId === task.id;
                  return (
                    <div
                      key={task.id}
                      onClick={() => setSelectedTaskId(task.id)}
                      className="cursor-pointer rounded-2xl border border-slate-200/80 bg-slate-50/40 p-4 transition hover:border-blue-300 hover:bg-white hover:shadow-xs"
                    >
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-slate-400">
                              {task.code}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.bg} ${st.text}`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                              {task.status}
                            </span>
                            <span className="text-xs text-slate-400">
                              ส่ง {formatThaiShortDate(task.dueDate)}
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm font-bold text-slate-900 sm:text-base">
                            {task.title}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span>ผู้สั่ง: {creator?.name ?? "สมาชิก"}</span>
                            <span>·</span>
                            <span>ผู้รับผิดชอบ:</span>
                            {taskAssignees.length > 0 ? (
                              <div className="flex flex-wrap items-center gap-1">
                                {taskAssignees.map((m) => (
                                  <span
                                    key={m.id}
                                    className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700"
                                  >
                                    <span
                                      className="flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold text-white"
                                      style={{ backgroundColor: m.avatarColor }}
                                    >
                                      {m.initials}
                                    </span>
                                    <span>{m.name}</span>
                                    {m.departmentRoles?.[activeDept.id] && (
                                      <span className="text-[10px] text-slate-400">
                                        ({m.departmentRoles[activeDept.id]})
                                      </span>
                                    )}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-amber-600">ยังไม่ระบุ</span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <div className="w-24 sm:w-28">
                            <div className="mb-1 flex justify-between text-[11px] font-bold text-slate-600">
                              <span>Checklist</span>
                              <span>{progress}%</span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                              <div
                                className={`h-full rounded-full ${
                                  progress === 100
                                    ? "bg-emerald-500"
                                    : "bg-blue-600"
                                }`}
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setAssigningTaskId((cur) =>
                                cur === task.id ? null : task.id
                              );
                            }}
                            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-300 hover:text-[#0D875A]"
                          >
                            <UserPlus className="h-3.5 w-3.5" />
                            <span>มอบหมาย</span>
                          </button>

                          {nextAct && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                updateTaskStatus(task.id, nextAct.next);
                              }}
                              className="rounded-full bg-[#109B68]/10 px-3 py-1.5 text-xs font-semibold text-[#0D875A] transition hover:bg-[#109B68] hover:text-white"
                            >
                              {nextAct.label} →
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Inline Quick Assignee Delegation Drawer */}
                      {isPickingAssignees && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="mt-3 border-t border-slate-200/80 pt-3"
                        >
                          <p className="mb-2 text-xs font-bold text-slate-700">
                            เลือกสมาชิกที่ต้องการมอบหมายงานนี้:
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {deptMembers.map((m) => {
                              const assigned = task.assigneeIds.includes(m.id);
                              const gRole =
                                m.departmentRoles?.[activeDept.id] || m.title;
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
                                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                                    assigned
                                      ? "border-[#109B68] bg-[#109B68] text-white"
                                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                                  }`}
                                >
                                  <span>{m.name}</span>
                                  {gRole && (
                                    <span
                                      className={`text-[10px] ${
                                        assigned ? "text-blue-100" : "text-slate-400"
                                      }`}
                                    >
                                      · {gRole}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Card 2: Files & Docs in Group */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <FileText className="h-5 w-5 text-emerald-600" />
                <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                  ไฟล์และเอกสารในกลุ่ม ({deptFiles.length})
                </h2>
              </div>

              <div className="flex items-center gap-2">
                {deptFiles.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setUploadOpen(true)}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>อัปโหลดไฟล์</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveTab("files")}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  <FolderOpen className="h-3.5 w-3.5 text-blue-600" />
                  <span>ไปที่ไฟล์</span>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                </button>
              </div>
            </div>

            {deptFiles.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/40 px-4 py-10 text-center">
                <EmptyFolderIllustration />
                <p className="mt-3 text-base font-bold text-slate-900">
                  ยังไม่มีไฟล์ในกลุ่มนี้
                </p>
                <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                  อัปโหลดหรือแชร์ไฟล์เพื่อเก็บข้อมูลของกลุ่มไว้ที่นี่
                </p>
                <button
                  type="button"
                  onClick={() => setUploadOpen(true)}
                  className="mt-5 inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-slate-700 shadow-xs transition hover:border-blue-400 hover:text-[#0D875A]"
                >
                  <Upload className="h-4 w-4" />
                  <span>อัปโหลดไฟล์</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {deptFiles.map((f) => {
                  const uploader = members.find((m) => m.id === f.uploadedById);
                  return (
                    <div
                      key={f.id}
                      onClick={() => setActiveTab("files")}
                      className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4 transition hover:border-blue-300 hover:bg-slate-50/50"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {f.name}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          V{f.currentVersion} · {f.size} · โดย{" "}
                          {uploader?.name ?? "สมาชิก"}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                        V{f.currentVersion}
                      </span>
                      {f.storagePath && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void downloadFromStorage(f.storagePath!, f.name);
                          }}
                          title="ดาวน์โหลดไฟล์"
                          className="rounded-full border border-slate-200 p-1.5 text-slate-600 hover:bg-blue-50 hover:text-[#0D875A]"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: EMBEDDED LIVE GROUP CHAT */}
      {activeTab === "chat" && (
        <div className="flex h-[calc(100dvh-16rem)] min-h-[400px] max-h-[640px] flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-card">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <MessageSquare className="h-4 w-4 text-blue-600" />
                <span>ห้องแชทกลุ่ม {activeDept.name}</span>
              </h2>
              <p className="text-xs text-slate-500">
                พูดคุย แนบไฟล์ และปักหมุดข้อความสำคัญเฉพาะสมาชิกในกลุ่มนี้
              </p>
            </div>
            {deptChannel && (
              <Link
                href={`/chat?channel=${deptChannel.id}`}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <span>เปิดเต็มหน้าจอ</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-5">
            {deptMessages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <MessageSquare className="h-10 w-10 text-slate-300" />
                <p className="mt-2 text-sm font-bold text-slate-700">
                  ยังไม่มีข้อความในห้องแชทกลุ่มนี้
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  พิมพ์ข้อความแรกด้านล่างเพื่อเริ่มคุยกับทีมในกลุ่มได้เลย
                </p>
              </div>
            ) : (
              deptMessages.map((msg) => {
                const sender = members.find((m) => m.id === msg.senderId);
                const isMe = msg.senderId === currentUser.id;
                return (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-2.5 ${
                      isMe ? "flex-row-reverse" : "flex-row"
                    }`}
                  >
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-xs"
                      style={{ backgroundColor: sender?.avatarColor ?? "#1E3A8A" }}
                    >
                      {sender?.initials ?? "US"}
                    </span>
                    <div
                      className={`flex max-w-[78%] flex-col ${
                        isMe ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`mb-1 flex items-center gap-1.5 text-[11px] ${
                          isMe ? "flex-row-reverse" : "flex-row"
                        }`}
                      >
                        <span className="font-bold text-slate-900">
                          {isMe ? "คุณ" : sender?.name ?? "สมาชิก"}
                        </span>
                        <span className="text-slate-400">{msg.timestamp}</span>
                        <button
                          type="button"
                          onClick={() => togglePinMessage(msg.id)}
                          title="ปักหมุดข้อความ"
                          className={`rounded p-0.5 ${
                            msg.isPinned
                              ? "text-amber-500"
                              : "text-slate-300 hover:text-slate-600"
                          }`}
                        >
                          <Pin className="h-3 w-3" />
                        </button>
                        {!msg.linkedTaskId && msg.content && (
                          <button
                            type="button"
                            onClick={() => setTaskFromMsg(msg)}
                            title="สร้างงานจากข้อความนี้"
                            className="inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-semibold text-[#109B68] hover:bg-emerald-50"
                          >
                            <ListTodo className="h-3 w-3" />
                            สร้างงาน
                          </button>
                        )}
                      </div>

                      <div
                        className={`rounded-2xl px-4 py-2.5 text-left text-sm leading-relaxed shadow-xs ${
                          isMe
                            ? "rounded-tr-sm bg-[#109B68] text-white"
                            : "rounded-tl-sm border border-slate-200/80 bg-slate-50 text-slate-800"
                        }`}
                      >
                        {msg.content && <p>{msg.content}</p>}
                        {msg.attachment && (
                          <div
                            className={`mt-2 flex flex-wrap items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                              isMe
                                ? "bg-white/15 text-white"
                                : "border border-slate-200 bg-white text-blue-700"
                            }`}
                          >
                            <Paperclip className="h-3.5 w-3.5 shrink-0" />
                            <span className="break-all">{msg.attachment.name}</span>
                            <span
                              className={`text-[11px] font-normal ${
                                isMe ? "text-blue-100" : "text-slate-400"
                              }`}
                            >
                              ({msg.attachment.size})
                            </span>
                            {msg.attachment.storagePath && (
                              <button
                                type="button"
                                onClick={() =>
                                  void downloadFromStorage(
                                    msg.attachment!.storagePath!,
                                    msg.attachment!.name
                                  )
                                }
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition ${
                                  isMe
                                    ? "bg-white text-[#0D875A] hover:bg-blue-50"
                                    : "bg-blue-50 text-[#0D875A] hover:bg-[#109B68] hover:text-white"
                                }`}
                              >
                                <Download className="h-3 w-3" />
                                <span>ดาวน์โหลด</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form
            onSubmit={handleSendGroupChat}
            className="border-t border-slate-100 bg-slate-50/50 p-3.5"
          >
            <input
              ref={chatFileInputRef}
              type="file"
              onChange={(e) => setChatFile(e.target.files?.[0] ?? null)}
              className="hidden"
            />
            {chatFile && (
              <div className="mb-2 flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs">
                <span className="flex items-center gap-2 font-semibold text-[#0D875A]">
                  <Paperclip className="h-3.5 w-3.5" />
                  <span>
                    เตรียมส่งไฟล์: {chatFile.name} (
                    {Math.max(1, Math.round(chatFile.size / 1024))} KB)
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setChatFile(null);
                    if (chatFileInputRef.current)
                      chatFileInputRef.current.value = "";
                  }}
                  className="text-slate-400 hover:text-rose-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => chatFileInputRef.current?.click()}
                title="เลือกไฟล์จากเครื่องเพื่อส่งในแชท"
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-600 hover:border-blue-300 hover:text-[#0D875A]"
              >
                <Paperclip className="h-4 w-4" />
                <span className="hidden sm:inline">เพิ่มไฟล์</span>
              </button>
              <input
                value={chatDraft}
                onChange={(e) => setChatDraft(e.target.value)}
                placeholder={`พิมพ์ข้อความคุยกับทุกคนในกลุ่ม ${activeDept.name}...`}
                className="flex-1 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#109B68]"
              />
              <button
                type="submit"
                disabled={sendingChat}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#109B68] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0D875A] disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{sendingChat ? "กำลังส่ง..." : "ส่ง"}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: FULL GROUP FILES & VERSIONS */}
      {activeTab === "files" && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 sm:text-lg">
                <FolderOpen className="h-5 w-5 text-blue-600" />
                <span>ไฟล์และเวอร์ชันทั้งหมดของกลุ่ม {activeDept.name}</span>
              </h2>
              <p className="text-xs text-slate-500">
                เก็บไฟล์งานแยกเฉพาะกลุ่มนี้ พร้อมประวัติการอัปเดตเวอร์ชัน V1 / V2
              </p>
            </div>

            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#109B68] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D875A]"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>อัปโหลดไฟล์ใหม่</span>
            </button>
          </div>

          {deptFiles.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/40 px-4 py-12 text-center">
              <EmptyFolderIllustration />
              <p className="mt-3 text-base font-bold text-slate-900">
                ยังไม่มีไฟล์ในกลุ่มนี้
              </p>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                อัปโหลดหรือแชร์ไฟล์เพื่อเก็บข้อมูลของกลุ่มไว้ที่นี่
              </p>
              <button
                type="button"
                onClick={() => setUploadOpen(true)}
                className="mt-5 inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-slate-700 hover:border-blue-400 hover:text-[#0D875A]"
              >
                <Upload className="h-4 w-4" />
                <span>อัปโหลดไฟล์</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {deptFiles.map((f) => {
                const uploader = members.find((m) => m.id === f.uploadedById);
                return (
                  <div
                    key={f.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-blue-600" />
                        <p className="text-sm font-bold text-slate-900">{f.name}</p>
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                          V{f.currentVersion}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {f.description} · อัปโหลดโดย {uploader?.name ?? "สมาชิก"} ·{" "}
                        {f.uploadedAt}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                      {f.storagePath && (
                        <button
                          type="button"
                          onClick={() =>
                            void downloadFromStorage(f.storagePath!, f.name)
                          }
                          className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-[#0D875A] hover:bg-[#109B68] hover:text-white"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>ดาวน์โหลด</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          uploadFileVersion(
                            f.id,
                            `อัปเดตเวอร์ชันใหม่ V${f.currentVersion + 1}`
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#0D875A]"
                      >
                        <History className="h-3.5 w-3.5" />
                        <span>อัปเดตเป็น V{f.currentVersion + 1}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {renderModals()}

      <TaskModal taskId={selectedTaskId} onClose={() => setSelectedTaskId(null)} />
      <CreateTaskModal
        open={createTaskOpen}
        onClose={() => {
          setCreateTaskOpen(false);
          setDelegateAssigneeIds(undefined);
        }}
        initialDepartmentId={activeDept.id}
        initialAssigneeIds={delegateAssigneeIds}
        onCreated={(id) => setSelectedTaskId(id)}
      />
      <CreateTaskModal
        open={Boolean(taskFromMsg)}
        onClose={() => setTaskFromMsg(null)}
        initialTitle={taskFromMsg ? taskFromMsg.content.slice(0, 60) : ""}
        initialDescription={
          taskFromMsg
            ? `สร้างจากข้อความในทีม ${activeDept.name}: "${taskFromMsg.content}"`
            : ""
        }
        initialDepartmentId={activeDept.id}
        initialDueDate={
          (taskFromMsg && parseThaiRelativeDate(taskFromMsg.content)) ||
          getDefaultDueDateIso(3)
        }
        sourceMessageId={taskFromMsg?.id}
        sourceChannelName={`#${activeDept.name}`}
        onCreated={(id) => setSelectedTaskId(id)}
      />
    </div>
  );
}

export default function WorkGroupsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">กำลังโหลดข้อมูลทีม...</div>}>
      <WorkGroupsPageInner />
    </Suspense>
  );
}
