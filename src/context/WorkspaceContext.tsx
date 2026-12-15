"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  SEED_ACTIVITY_LOGS,
  SEED_ANNOUNCEMENTS,
  SEED_CALENDAR_EVENTS,
  SEED_CHANNELS,
  SEED_DEPARTMENTS,
  SEED_FILES,
  SEED_KNOWLEDGE_DOCS,
  SEED_MEMBERS,
  SEED_MESSAGES,
  SEED_NOTIFICATIONS,
  SEED_PROJECT_ARCHIVES,
  SEED_TASKS,
} from "@/data/seed";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import {
  fetchWorkspaceFromSupabase,
  syncDelete,
  syncInsert,
  syncUpdate,
} from "@/lib/supabaseService";
import {
  ActivityLog,
  Announcement,
  CalendarEvent,
  Channel,
  ChatAttachment,
  ChatMessage,
  Department,
  KnowledgeDoc,
  Member,
  NotificationItem,
  ProjectArchive,
  RevisionItem,
  Role,
  Task,
  TaskPriority,
  TaskStatus,
  WorkspaceFile,
} from "@/types/workspace";

interface WorkspaceState {
  currentUserId: string;
  members: Member[];
  departments: Department[];
  tasks: Task[];
  channels: Channel[];
  messages: ChatMessage[];
  files: WorkspaceFile[];
  announcements: Announcement[];
  calendarEvents: CalendarEvent[];
  knowledgeDocs: KnowledgeDoc[];
  projectArchives: ProjectArchive[];
  notifications: NotificationItem[];
  activityLogs: ActivityLog[];
}

interface NewTaskInput {
  title: string;
  description: string;
  departmentId: string;
  projectName: string;
  assigneeIds: string[];
  priority: TaskPriority;
  dueDate: string;
  subtasks: string[];
  sourceMessageId?: string;
  sourceChannelName?: string;
  isMyDay?: boolean;
}

interface WorkspaceContextValue extends WorkspaceState {
  currentUser: Member;
  isHydrated: boolean;
  supabaseStatus: "local" | "connected" | "unseeded";
  lastSyncedAt: string | null;
  authUserEmail: string | null;
  refreshFromSupabase: () => Promise<void>;
  signInWithSupabase: (email: string, password: string) => Promise<string | null>;
  signUpWithSupabase: (email: string, password: string, fullName: string) => Promise<string | null>;
  signOutSupabase: () => Promise<void>;
  setCurrentUser: (userId: string) => void;
  updateMemberRole: (userId: string, role: Role) => void;
  addDepartment: (name: string, shortName: string, description: string, headId: string) => void;
  createTask: (input: NewTaskInput) => Task;
  updateTaskStatus: (taskId: string, status: TaskStatus) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  addSubtask: (taskId: string, title: string) => void;
  toggleMyDay: (taskId: string) => void;
  addTaskComment: (taskId: string, content: string) => void;
  submitTaskWork: (taskId: string, fileName: string, notes: string) => void;
  reviewTaskSubmission: (
    taskId: string,
    submissionId: string,
    decision: "Approved" | "Revision Required",
    comment: string,
    revisionLabels?: string[]
  ) => void;
  toggleRevisionItem: (taskId: string, submissionId: string, itemId: string) => void;
  sendMessage: (
    channelId: string,
    content: string,
    attachment?: ChatAttachment,
    replyToId?: string
  ) => void;
  togglePinMessage: (messageId: string) => void;
  toggleSaveMessage: (messageId: string) => void;
  markChannelRead: (channelId: string) => void;
  createAnnouncement: (
    title: string,
    content: string,
    category: Announcement["category"],
    isPinned: boolean
  ) => void;
  toggleAcknowledgeAnnouncement: (announcementId: string) => void;
  togglePinAnnouncement: (announcementId: string) => void;
  reactAnnouncement: (announcementId: string) => void;
  addAnnouncementComment: (announcementId: string, content: string) => void;
  uploadFile: (
    name: string,
    folder: WorkspaceFile["folder"],
    fileType: WorkspaceFile["fileType"],
    departmentId: string,
    description: string,
    taskId?: string
  ) => void;
  uploadFileVersion: (fileId: string, note: string) => void;
  addCalendarEvent: (
    title: string,
    date: string,
    time: string,
    type: CalendarEvent["type"],
    departmentId: string
  ) => void;
  addKnowledgeDoc: (
    title: string,
    category: KnowledgeDoc["category"],
    departmentId: string,
    summary: string,
    body: string
  ) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  resetDemoData: () => void;
}

const STORAGE_KEY = "workspace_platform_state_v1";

function getInitialState(): WorkspaceState {
  return {
    currentUserId: "u-phum",
    members: SEED_MEMBERS,
    departments: SEED_DEPARTMENTS,
    tasks: SEED_TASKS,
    channels: SEED_CHANNELS,
    messages: SEED_MESSAGES,
    files: SEED_FILES,
    announcements: SEED_ANNOUNCEMENTS,
    calendarEvents: SEED_CALENDAR_EVENTS,
    knowledgeDocs: SEED_KNOWLEDGE_DOCS,
    projectArchives: SEED_PROJECT_ARCHIVES,
    notifications: SEED_NOTIFICATIONS,
    activityLogs: SEED_ACTIVITY_LOGS,
  };
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<WorkspaceState>(getInitialState);
  const [isHydrated, setIsHydrated] = useState(false);
  const [supabaseStatus, setSupabaseStatus] = useState<
    "local" | "connected" | "unseeded"
  >("local");
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [authUserEmail, setAuthUserEmail] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<WorkspaceState>;
        setState((prev) => ({
          ...prev,
          ...parsed,
        }));
      }
    } catch {
      // ignore corrupted storage
    } finally {
      setIsHydrated(true);
    }
  }, []);

  const refreshFromSupabase = async () => {
    if (!isSupabaseConfigured || !supabase) return;
    const remote = await fetchWorkspaceFromSupabase();
    if (remote) {
      setSupabaseStatus("connected");
      const now = new Date();
      setLastSyncedAt(
        `${String(now.getHours()).padStart(2, "0")}:${String(
          now.getMinutes()
        ).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`
      );
      setState((prev) => ({
        ...prev,
        ...(remote.members ? { members: remote.members } : {}),
        ...(remote.departments ? { departments: remote.departments } : {}),
        ...(remote.tasks ? { tasks: remote.tasks } : {}),
        ...(remote.channels ? { channels: remote.channels } : {}),
        ...(remote.messages ? { messages: remote.messages } : {}),
        ...(remote.files ? { files: remote.files } : {}),
        ...(remote.announcements ? { announcements: remote.announcements } : {}),
        ...(remote.calendarEvents ? { calendarEvents: remote.calendarEvents } : {}),
        ...(remote.knowledgeDocs ? { knowledgeDocs: remote.knowledgeDocs } : {}),
        ...(remote.projectArchives ? { projectArchives: remote.projectArchives } : {}),
        ...(remote.notifications ? { notifications: remote.notifications } : {}),
        ...(remote.activityLogs ? { activityLogs: remote.activityLogs } : {}),
      }));
    } else {
      setSupabaseStatus("unseeded");
    }
  };

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;

    const init = async () => {
      await refreshFromSupabase();
      const { data } = await supabase!.auth.getUser();
      if (active && data.user?.email) {
        setAuthUserEmail(data.user.email);
      }
    };

    void init();

    const channel = supabase
      .channel("workspace-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tasks" },
        () => void refreshFromSupabase()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "messages" },
        () => void refreshFromSupabase()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "announcements" },
        () => void refreshFromSupabase()
      )
      .subscribe();

    return () => {
      active = false;
      supabase?.removeChannel(channel);
    };
  }, []);

  const signInWithSupabase = async (
    email: string,
    password: string
  ): Promise<string | null> => {
    if (!supabase) return "Supabase ยังไม่ได้ตั้งค่า";
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) return error.message;
    setAuthUserEmail(data.user?.email ?? email);
    return null;
  };

  const signUpWithSupabase = async (
    email: string,
    password: string,
    fullName: string
  ): Promise<string | null> => {
    if (!supabase) return "Supabase ยังไม่ได้ตั้งค่า";
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    if (error) return error.message;
    setAuthUserEmail(data.user?.email ?? email);
    return null;
  };

  const signOutSupabase = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setAuthUserEmail(null);
  };

  useEffect(() => {
    if (!isHydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota error
    }
  }, [state, isHydrated]);

  const currentUser =
    state.members.find((m) => m.id === state.currentUserId) ?? state.members[0];

  const nowLabel = () => {
    const d = new Date();
    return `วันนี้ ${String(d.getHours()).padStart(2, "0")}:${String(
      d.getMinutes()
    ).padStart(2, "0")}`;
  };

  const setCurrentUser = (userId: string) => {
    setState((prev) => ({ ...prev, currentUserId: userId }));
  };

  const updateMemberRole = (userId: string, role: Role) => {
    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m.id === userId ? { ...m, role } : m)),
      activityLogs: [
        {
          id: `log-${Date.now()}`,
          actorId: prev.currentUserId,
          action: "อัปเดตสิทธิ์สมาชิก",
          detail: `เปลี่ยนสิทธิ์เป็น ${role}`,
          timestamp: nowLabel(),
        },
        ...prev.activityLogs,
      ],
    }));
  };

  const addDepartment = (
    name: string,
    shortName: string,
    description: string,
    headId: string
  ) => {
    const newId = `dept-${Date.now()}`;
    const dept: Department = {
      id: newId,
      name,
      shortName: shortName.toUpperCase().slice(0, 4),
      description,
      color: "#2563EB",
      badgeBg: "bg-blue-50",
      badgeText: "text-blue-700",
      headId,
    };
    const ch: Channel = {
      id: `ch-${newId}`,
      name: name.toLowerCase().replace(/\s+/g, "-"),
      kind: "department",
      departmentId: newId,
      description: `ห้องประจำฝ่าย ${name}`,
      memberIds: [headId, state.currentUserId],
      unreadCount: 0,
    };
    setState((prev) => ({
      ...prev,
      departments: [...prev.departments, dept],
      channels: [...prev.channels, ch],
    }));
  };

  const createTask = (input: NewTaskInput): Task => {
    const nextNum = 101 + state.tasks.length;
    const newTaskId = `task-${Date.now()}`;
    const newTask: Task = {
      id: newTaskId,
      code: `TASK-${nextNum}`,
      title: input.title,
      description: input.description,
      departmentId: input.departmentId,
      projectName: input.projectName || "General Operations",
      createdById: state.currentUserId,
      assigneeIds: input.assigneeIds.length ? input.assigneeIds : [state.currentUserId],
      priority: input.priority,
      status: "To Do",
      startDate: "2026-12-14",
      dueDate: input.dueDate || "2026-12-20",
      isMyDay: input.isMyDay ?? true,
      attachmentCount: 0,
      linkCount: input.sourceMessageId ? 1 : 0,
      sourceMessageId: input.sourceMessageId,
      sourceChannelName: input.sourceChannelName,
      subtasks: input.subtasks
        .filter((t) => t.trim().length > 0)
        .map((title, idx) => ({
          id: `st-${Date.now()}-${idx}`,
          title: title.trim(),
          done: false,
        })),
      comments: [],
      submissions: [],
    };

    const taskChannel: Channel = {
      id: `ch-${newTaskId}`,
      name: `${newTask.code} · ${newTask.title.slice(0, 26)}`,
      kind: "task",
      taskId: newTaskId,
      departmentId: input.departmentId,
      description: `ห้องพูดคุยเฉพาะงาน ${newTask.code}`,
      memberIds: Array.from(new Set([state.currentUserId, ...newTask.assigneeIds])),
      unreadCount: 0,
    };

    const newCalendarEvent: CalendarEvent = {
      id: `ev-${Date.now()}`,
      title: `Deadline: ${newTask.title} (${newTask.code})`,
      date: newTask.dueDate,
      time: "17:00",
      type: "deadline",
      departmentId: newTask.departmentId,
      taskId: newTaskId,
    };

    const newLog: ActivityLog = {
      id: `log-${Date.now()}`,
      taskId: newTaskId,
      actorId: state.currentUserId,
      action: input.sourceMessageId ? "สร้างงานจากข้อความแชท" : "สร้างงานใหม่",
      detail: `${newTask.code} · ${newTask.title}`,
      timestamp: nowLabel(),
    };

    const newNoti: NotificationItem = {
      id: `noti-${Date.now()}`,
      title: `มีงานใหม่ ${newTask.code}`,
      body: `${currentUser.name} สร้างงาน "${newTask.title}"`,
      kind: "task",
      timestamp: "เมื่อสักครู่",
      read: false,
      href: `/tasks?task=${newTaskId}`,
    };

    setState((prev) => ({
      ...prev,
      tasks: [newTask, ...prev.tasks],
      channels: [...prev.channels, taskChannel],
      calendarEvents: [...prev.calendarEvents, newCalendarEvent],
      activityLogs: [newLog, ...prev.activityLogs],
      notifications: [newNoti, ...prev.notifications],
      messages: input.sourceMessageId
        ? prev.messages.map((m) =>
            m.id === input.sourceMessageId ? { ...m, linkedTaskId: newTaskId } : m
          )
        : prev.messages,
    }));

    void syncInsert("tasks", {
      id: newTask.id,
      code: newTask.code,
      workspace_id: "ws-main",
      department_id: newTask.departmentId,
      project_name: newTask.projectName,
      title: newTask.title,
      description: newTask.description,
      priority: newTask.priority,
      status: newTask.status,
      start_date: newTask.startDate,
      due_date: newTask.dueDate,
      created_by_id: newTask.createdById,
      source_message_id: newTask.sourceMessageId ?? null,
      source_channel_name: newTask.sourceChannelName ?? null,
      is_my_day: Boolean(newTask.isMyDay),
    });
    newTask.assigneeIds.forEach((uid) => {
      void syncInsert("task_assignees", { task_id: newTask.id, user_id: uid });
    });
    newTask.subtasks.forEach((st, idx) => {
      void syncInsert("task_subtasks", {
        id: st.id,
        task_id: newTask.id,
        title: st.title,
        done: st.done,
        sort_order: idx + 1,
      });
    });
    void syncInsert("channels", {
      id: taskChannel.id,
      workspace_id: "ws-main",
      name: taskChannel.name,
      kind: taskChannel.kind,
      department_id: taskChannel.departmentId,
      task_id: taskChannel.taskId,
      description: taskChannel.description,
    });
    void syncInsert("activity_logs", {
      id: newLog.id,
      workspace_id: "ws-main",
      task_id: newLog.taskId,
      actor_id: newLog.actorId,
      action: newLog.action,
      detail: newLog.detail,
      timestamp_label: newLog.timestamp,
    });

    return newTask;
  };

  const updateTaskStatus = (taskId: string, status: TaskStatus) => {
    void syncUpdate("tasks", { id: taskId }, { status });
    setState((prev) => {
      const target = prev.tasks.find((t) => t.id === taskId);
      if (!target || target.status === status) return prev;
      return {
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, status } : t)),
        activityLogs: [
          {
            id: `log-${Date.now()}`,
            taskId,
            actorId: prev.currentUserId,
            action: "เปลี่ยนสถานะงาน",
            detail: `${target.code} · ${target.status} → ${status}`,
            timestamp: nowLabel(),
          },
          ...prev.activityLogs,
        ],
      };
    });
  };

  const toggleSubtask = (taskId: string, subtaskId: string) => {
    const curSub = state.tasks
      .find((t) => t.id === taskId)
      ?.subtasks.find((s) => s.id === subtaskId);
    if (curSub) {
      void syncUpdate("task_subtasks", { id: subtaskId }, { done: !curSub.done });
    }
    setState((prev) => {
      const target = prev.tasks.find((t) => t.id === taskId);
      if (!target) return prev;
      const sub = target.subtasks.find((s) => s.id === subtaskId);
      const updatedSubtasks = target.subtasks.map((s) =>
        s.id === subtaskId ? { ...s, done: !s.done } : s
      );
      const nextStatus: TaskStatus =
        target.status === "To Do" && updatedSubtasks.some((s) => s.done)
          ? "In Progress"
          : target.status;

      return {
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId ? { ...t, subtasks: updatedSubtasks, status: nextStatus } : t
        ),
        activityLogs: [
          {
            id: `log-${Date.now()}`,
            taskId,
            actorId: prev.currentUserId,
            action: sub?.done ? "ยกเลิกการติ๊ก Checklist" : "ติ๊ก Checklist เสร็จสิ้น",
            detail: `${target.code} · ${sub?.title ?? ""}`,
            timestamp: nowLabel(),
          },
          ...prev.activityLogs,
        ],
      };
    });
  };

  const addSubtask = (taskId: string, title: string) => {
    if (!title.trim()) return;
    const newId = `st-${Date.now()}`;
    const target = state.tasks.find((t) => t.id === taskId);
    void syncInsert("task_subtasks", {
      id: newId,
      task_id: taskId,
      title: title.trim(),
      done: false,
      sort_order: (target?.subtasks.length ?? 0) + 1,
    });
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: [
                ...t.subtasks,
                { id: newId, title: title.trim(), done: false },
              ],
            }
          : t
      ),
    }));
  };

  const toggleMyDay = (taskId: string) => {
    const cur = state.tasks.find((t) => t.id === taskId);
    if (cur) {
      void syncUpdate("tasks", { id: taskId }, { is_my_day: !cur.isMyDay });
    }
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, isMyDay: !t.isMyDay } : t
      ),
    }));
  };

  const addTaskComment = (taskId: string, content: string) => {
    if (!content.trim()) return;
    const commentId = `c-${Date.now()}`;
    const createdAt = nowLabel();
    const target = state.tasks.find((t) => t.id === taskId);
    void syncInsert("task_comments", {
      id: commentId,
      task_id: taskId,
      author_id: state.currentUserId,
      content: content.trim(),
      created_at_label: createdAt,
    });
    setState((prev) => {
      return {
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                comments: [
                  ...t.comments,
                  {
                    id: commentId,
                    authorId: prev.currentUserId,
                    content: content.trim(),
                    createdAt,
                  },
                ],
              }
            : t
        ),
        activityLogs: [
          {
            id: `log-${Date.now()}`,
            taskId,
            actorId: prev.currentUserId,
            action: "แสดงความคิดเห็นในงาน",
            detail: `${target?.code ?? ""} · "${content.trim().slice(0, 48)}"`,
            timestamp: createdAt,
          },
          ...prev.activityLogs,
        ],
      };
    });
  };

  const submitTaskWork = (taskId: string, fileName: string, notes: string) => {
    if (!fileName.trim()) return;
    const target = state.tasks.find((t) => t.id === taskId);
    if (!target) return;
    const nextVer = target.submissions.length + 1;
    const subId = `sub-${Date.now()}`;
    const fileId = `file-${Date.now()}`;
    const logId = `log-${Date.now()}`;
    const submittedAt = `14 ธ.ค. 2026 · ${nowLabel().replace("วันนี้ ", "")}`;
    const dept = state.departments.find((d) => d.id === target.departmentId);
    const folderMap: Record<string, WorkspaceFile["folder"]> = {
      "dept-mkt": "02. Marketing",
      "dept-des": "03. Design",
      "dept-fin": "04. Finance",
      "dept-ops": "05. Operations",
    };
    const folder = folderMap[target.departmentId] ?? "06. Projects";
    const fileType = fileName.endsWith(".xlsx")
      ? "xlsx"
      : fileName.endsWith(".docx")
      ? "docx"
      : fileName.endsWith(".png")
      ? "png"
      : "pdf";

    void syncInsert("submissions", {
      id: subId,
      task_id: taskId,
      version: nextVer,
      submitted_by_id: state.currentUserId,
      submitted_at_label: submittedAt,
      file_name: fileName.trim(),
      notes: notes.trim() || `ส่งงานเวอร์ชัน ${nextVer}`,
      status: "Pending Review",
    });
    void syncUpdate(
      "tasks",
      { id: taskId },
      { status: "Pending Review", attachment_count: target.attachmentCount + 1 }
    );
    void syncInsert("files", {
      id: fileId,
      workspace_id: "ws-main",
      name: fileName.trim(),
      folder,
      file_type: fileType,
      size_label: "2.4 MB",
      department_id: target.departmentId,
      task_id: taskId,
      uploaded_by_id: state.currentUserId,
      uploaded_at_label: "14 ธ.ค. 2026",
      current_version: nextVer,
      description: `ไฟล์ส่งงานสำหรับ ${target.code} (${dept?.name ?? ""})`,
    });
    void syncInsert("file_versions", {
      id: `fv-${Date.now()}`,
      file_id: fileId,
      version: nextVer,
      uploaded_by_id: state.currentUserId,
      uploaded_at_label: nowLabel(),
      note: notes.trim() || `ส่งงาน ${target.code} V${nextVer}`,
      size_label: "2.4 MB",
    });
    void syncInsert("activity_logs", {
      id: logId,
      workspace_id: "ws-main",
      task_id: taskId,
      actor_id: state.currentUserId,
      action: `ส่งงานเวอร์ชัน V${nextVer}`,
      detail: `${target.code} · ${fileName.trim()} → รอตรวจสอบ`,
      timestamp_label: nowLabel(),
    });

    setState((prev) => {
      const newSubmission = {
        id: subId,
        version: nextVer,
        submittedById: prev.currentUserId,
        submittedAt,
        fileName: fileName.trim(),
        notes: notes.trim() || `ส่งงานเวอร์ชัน ${nextVer}`,
        status: "Pending Review" as const,
        revisionItems: [],
      };

      const newFile: WorkspaceFile = {
        id: fileId,
        name: fileName.trim(),
        folder,
        fileType,
        size: "2.4 MB",
        departmentId: target.departmentId,
        taskId,
        uploadedById: prev.currentUserId,
        uploadedAt: "14 ธ.ค. 2026",
        currentVersion: nextVer,
        versions: [
          {
            version: nextVer,
            uploadedById: prev.currentUserId,
            uploadedAt: nowLabel(),
            note: notes.trim() || `ส่งงาน ${target.code} V${nextVer}`,
            size: "2.4 MB",
          },
        ],
        description: `ไฟล์ส่งงานสำหรับ ${target.code} (${dept?.name ?? ""})`,
      };

      return {
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status: "Pending Review",
                attachmentCount: t.attachmentCount + 1,
                submissions: [newSubmission, ...t.submissions],
              }
            : t
        ),
        files: [newFile, ...prev.files],
        activityLogs: [
          {
            id: logId,
            taskId,
            actorId: prev.currentUserId,
            action: `ส่งงานเวอร์ชัน V${nextVer}`,
            detail: `${target.code} · ${fileName.trim()} → รอตรวจสอบ`,
            timestamp: nowLabel(),
          },
          ...prev.activityLogs,
        ],
        notifications: [
          {
            id: `noti-${Date.now()}`,
            title: `มีงานส่งตรวจใหม่ ${target.code}`,
            body: `${currentUser.name} ส่งไฟล์ ${fileName.trim()} (V${nextVer})`,
            kind: "review",
            timestamp: "เมื่อสักครู่",
            read: false,
            href: `/tasks?task=${taskId}`,
          },
          ...prev.notifications,
        ],
      };
    });
  };

  const reviewTaskSubmission = (
    taskId: string,
    submissionId: string,
    decision: "Approved" | "Revision Required",
    comment: string,
    revisionLabels: string[] = []
  ) => {
    const target = state.tasks.find((t) => t.id === taskId);
    if (!target) return;
    const revItems: RevisionItem[] = revisionLabels
      .filter((l) => l.trim().length > 0)
      .map((label, idx) => ({
        id: `rev-${Date.now()}-${idx}`,
        label: label.trim(),
        resolved: false,
      }));
    const nextTaskStatus: TaskStatus =
      decision === "Approved" ? "Completed" : "Revision Required";

    void syncUpdate(
      "submissions",
      { id: submissionId },
      {
        status: decision,
        reviewer_id: state.currentUserId,
        review_comment: comment.trim(),
        reviewed_at_label: nowLabel(),
      }
    );
    void syncUpdate("tasks", { id: taskId }, { status: nextTaskStatus });
    if (decision === "Approved") {
      target.subtasks.forEach((s) => {
        void syncUpdate("task_subtasks", { id: s.id }, { done: true });
      });
    }
    revItems.forEach((ri) => {
      void syncInsert("revision_items", {
        id: ri.id,
        submission_id: submissionId,
        label: ri.label,
        resolved: false,
      });
    });

    setState((prev) => {
      return {
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status: nextTaskStatus,
                subtasks:
                  decision === "Approved"
                    ? t.subtasks.map((s) => ({ ...s, done: true }))
                    : t.subtasks,
                submissions: t.submissions.map((sub) =>
                  sub.id === submissionId
                    ? {
                        ...sub,
                        status: decision,
                        reviewerId: prev.currentUserId,
                        reviewComment: comment.trim(),
                        reviewedAt: nowLabel(),
                        revisionItems: revItems,
                      }
                    : sub
                ),
              }
            : t
        ),
        activityLogs: [
          {
            id: `log-${Date.now()}`,
            taskId,
            actorId: prev.currentUserId,
            action:
              decision === "Approved" ? "อนุมัติและปิดงาน" : "ส่งงานกลับแก้ไข",
            detail: `${target.code} · สถานะเปลี่ยนเป็น ${nextTaskStatus}`,
            timestamp: nowLabel(),
          },
          ...prev.activityLogs,
        ],
        notifications: [
          {
            id: `noti-${Date.now()}`,
            title:
              decision === "Approved"
                ? `อนุมัติงาน ${target.code} แล้ว`
                : `งาน ${target.code} ถูกส่งกลับแก้ไข`,
            body: comment.trim() || `ผู้ตรวจ: ${currentUser.name}`,
            kind: "review",
            timestamp: "เมื่อสักครู่",
            read: false,
            href: `/tasks?task=${taskId}`,
          },
          ...prev.notifications,
        ],
      };
    });
  };

  const toggleRevisionItem = (
    taskId: string,
    submissionId: string,
    itemId: string
  ) => {
    const curItem = state.tasks
      .find((t) => t.id === taskId)
      ?.submissions.find((s) => s.id === submissionId)
      ?.revisionItems.find((ri) => ri.id === itemId);
    if (curItem) {
      void syncUpdate("revision_items", { id: itemId }, { resolved: !curItem.resolved });
    }
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              submissions: t.submissions.map((sub) =>
                sub.id === submissionId
                  ? {
                      ...sub,
                      revisionItems: sub.revisionItems.map((ri) =>
                        ri.id === itemId ? { ...ri, resolved: !ri.resolved } : ri
                      ),
                    }
                  : sub
              ),
            }
          : t
      ),
    }));
  };

  const sendMessage = (
    channelId: string,
    content: string,
    attachment?: ChatAttachment,
    replyToId?: string
  ) => {
    if (!content.trim() && !attachment) return;
    const msg: ChatMessage = {
      id: `msg-${Date.now()}`,
      channelId,
      senderId: state.currentUserId,
      content: content.trim(),
      timestamp: nowLabel(),
      attachment,
      replyToId,
    };
    setState((prev) => ({
      ...prev,
      messages: [...prev.messages, msg],
    }));
    void syncInsert("messages", {
      id: msg.id,
      channel_id: msg.channelId,
      sender_id: msg.senderId,
      content: msg.content,
      timestamp_label: msg.timestamp,
      reply_to_id: msg.replyToId ?? null,
      attachment_json: msg.attachment ?? null,
    });
  };

  const togglePinMessage = (messageId: string) => {
    setState((prev) => ({
      ...prev,
      messages: prev.messages.map((m) =>
        m.id === messageId ? { ...m, isPinned: !m.isPinned } : m
      ),
    }));
  };

  const toggleSaveMessage = (messageId: string) => {
    setState((prev) => ({
      ...prev,
      messages: prev.messages.map((m) =>
        m.id === messageId ? { ...m, isSaved: !m.isSaved } : m
      ),
    }));
  };

  const markChannelRead = (channelId: string) => {
    setState((prev) => ({
      ...prev,
      channels: prev.channels.map((ch) =>
        ch.id === channelId ? { ...ch, unreadCount: 0 } : ch
      ),
    }));
  };

  const createAnnouncement = (
    title: string,
    content: string,
    category: Announcement["category"],
    isPinned: boolean
  ) => {
    const newAnn: Announcement = {
      id: `ann-${Date.now()}`,
      category,
      title: title.trim(),
      content: content.trim(),
      authorId: state.currentUserId,
      createdAt: nowLabel(),
      isPinned,
      acknowledgedByIds: [state.currentUserId],
      reactions: 1,
      comments: [],
    };
    setState((prev) => ({
      ...prev,
      announcements: [newAnn, ...prev.announcements],
      notifications: [
        {
          id: `noti-${Date.now()}`,
          title: "ประกาศใหม่ในองค์กร",
          body: title.trim(),
          kind: "announcement",
          timestamp: "เมื่อสักครู่",
          read: false,
          href: "/announcements",
        },
        ...prev.notifications,
      ],
    }));
    void syncInsert("announcements", {
      id: newAnn.id,
      workspace_id: "ws-main",
      category: newAnn.category,
      title: newAnn.title,
      content: newAnn.content,
      author_id: newAnn.authorId,
      created_at_label: newAnn.createdAt,
      is_pinned: newAnn.isPinned,
      reactions: newAnn.reactions,
    });
  };

  const toggleAcknowledgeAnnouncement = (announcementId: string) => {
    const existing = state.announcements
      .find((a) => a.id === announcementId)
      ?.acknowledgedByIds.includes(state.currentUserId);
    if (existing) {
      void syncDelete("announcement_reads", {
        announcement_id: announcementId,
        user_id: state.currentUserId,
      });
    } else {
      void syncInsert("announcement_reads", {
        announcement_id: announcementId,
        user_id: state.currentUserId,
      });
    }
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements.map((a) => {
        if (a.id !== announcementId) return a;
        const exists = a.acknowledgedByIds.includes(prev.currentUserId);
        return {
          ...a,
          acknowledgedByIds: exists
            ? a.acknowledgedByIds.filter((id) => id !== prev.currentUserId)
            : [...a.acknowledgedByIds, prev.currentUserId],
        };
      }),
    }));
  };

  const togglePinAnnouncement = (announcementId: string) => {
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements.map((a) =>
        a.id === announcementId ? { ...a, isPinned: !a.isPinned } : a
      ),
    }));
  };

  const reactAnnouncement = (announcementId: string) => {
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements.map((a) =>
        a.id === announcementId ? { ...a, reactions: a.reactions + 1 } : a
      ),
    }));
  };

  const addAnnouncementComment = (announcementId: string, content: string) => {
    if (!content.trim()) return;
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements.map((a) =>
        a.id === announcementId
          ? {
              ...a,
              comments: [
                ...a.comments,
                {
                  id: `ac-${Date.now()}`,
                  authorId: prev.currentUserId,
                  content: content.trim(),
                  createdAt: nowLabel(),
                },
              ],
            }
          : a
      ),
    }));
  };

  const uploadFile = (
    name: string,
    folder: WorkspaceFile["folder"],
    fileType: WorkspaceFile["fileType"],
    departmentId: string,
    description: string,
    taskId?: string
  ) => {
    const newFile: WorkspaceFile = {
      id: `file-${Date.now()}`,
      name: name.trim(),
      folder,
      fileType,
      size: "1.8 MB",
      departmentId,
      taskId,
      uploadedById: state.currentUserId,
      uploadedAt: "14 ธ.ค. 2026",
      currentVersion: 1,
      description: description.trim() || "อัปโหลดเข้าสู่คลังเอกสารกลาง",
      versions: [
        {
          version: 1,
          uploadedById: state.currentUserId,
          uploadedAt: nowLabel(),
          note: "อัปโหลดครั้งแรก",
          size: "1.8 MB",
        },
      ],
    };
    setState((prev) => ({
      ...prev,
      files: [newFile, ...prev.files],
      activityLogs: [
        {
          id: `log-${Date.now()}`,
          taskId,
          actorId: prev.currentUserId,
          action: "อัปโหลดไฟล์เข้าคลังกลาง",
          detail: `${name.trim()} (${folder})`,
          timestamp: nowLabel(),
        },
        ...prev.activityLogs,
      ],
    }));
    void syncInsert("files", {
      id: newFile.id,
      workspace_id: "ws-main",
      name: newFile.name,
      folder: newFile.folder,
      file_type: newFile.fileType,
      size_label: newFile.size,
      department_id: newFile.departmentId,
      task_id: newFile.taskId ?? null,
      uploaded_by_id: newFile.uploadedById,
      uploaded_at_label: newFile.uploadedAt,
      current_version: 1,
      description: newFile.description,
    });
    void syncInsert("file_versions", {
      id: `fv-${Date.now()}`,
      file_id: newFile.id,
      version: 1,
      uploaded_by_id: newFile.uploadedById,
      uploaded_at_label: nowLabel(),
      note: "อัปโหลดครั้งแรก",
      size_label: newFile.size,
    });
  };

  const uploadFileVersion = (fileId: string, note: string) => {
    setState((prev) => ({
      ...prev,
      files: prev.files.map((f) => {
        if (f.id !== fileId) return f;
        const nextVer = f.currentVersion + 1;
        return {
          ...f,
          currentVersion: nextVer,
          uploadedById: prev.currentUserId,
          uploadedAt: "14 ธ.ค. 2026",
          versions: [
            {
              version: nextVer,
              uploadedById: prev.currentUserId,
              uploadedAt: nowLabel(),
              note: note.trim() || `อัปเดตเวอร์ชัน V${nextVer}`,
              size: f.size,
            },
            ...f.versions,
          ],
        };
      }),
    }));
  };

  const addCalendarEvent = (
    title: string,
    date: string,
    time: string,
    type: CalendarEvent["type"],
    departmentId: string
  ) => {
    const ev: CalendarEvent = {
      id: `ev-${Date.now()}`,
      title: title.trim(),
      date,
      time: time || "10:00",
      type,
      departmentId,
    };
    setState((prev) => ({
      ...prev,
      calendarEvents: [...prev.calendarEvents, ev],
    }));
    void syncInsert("calendar_events", {
      id: ev.id,
      workspace_id: "ws-main",
      title: ev.title,
      event_date: ev.date,
      event_time: ev.time,
      event_type: ev.type,
      department_id: ev.departmentId,
    });
  };

  const addKnowledgeDoc = (
    title: string,
    category: KnowledgeDoc["category"],
    departmentId: string,
    summary: string,
    body: string
  ) => {
    const doc: KnowledgeDoc = {
      id: `kb-${Date.now()}`,
      title: title.trim(),
      category,
      departmentId,
      authorId: state.currentUserId,
      updatedAt: "14 ธ.ค. 2026",
      readTime: "3 นาที",
      summary: summary.trim(),
      sections: [{ heading: "รายละเอียดขั้นตอนการทำงาน", body: body.trim() }],
    };
    setState((prev) => ({
      ...prev,
      knowledgeDocs: [doc, ...prev.knowledgeDocs],
    }));
    void syncInsert("knowledge_documents", {
      id: doc.id,
      workspace_id: "ws-main",
      title: doc.title,
      category: doc.category,
      department_id: doc.departmentId,
      author_id: doc.authorId,
      updated_at_label: doc.updatedAt,
      read_time: doc.readTime,
      summary: doc.summary,
      sections_json: doc.sections,
    });
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    }));
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const resetDemoData = () => {
    const fresh = getInitialState();
    setState(fresh);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  };

  return (
    <WorkspaceContext.Provider
      value={{
        ...state,
        currentUser,
        isHydrated,
        supabaseStatus,
        lastSyncedAt,
        authUserEmail,
        refreshFromSupabase,
        signInWithSupabase,
        signUpWithSupabase,
        signOutSupabase,
        setCurrentUser,
        updateMemberRole,
        addDepartment,
        createTask,
        updateTaskStatus,
        toggleSubtask,
        addSubtask,
        toggleMyDay,
        addTaskComment,
        submitTaskWork,
        reviewTaskSubmission,
        toggleRevisionItem,
        sendMessage,
        togglePinMessage,
        toggleSaveMessage,
        markChannelRead,
        createAnnouncement,
        toggleAcknowledgeAnnouncement,
        togglePinAnnouncement,
        reactAnnouncement,
        addAnnouncementComment,
        uploadFile,
        uploadFileVersion,
        addCalendarEvent,
        addKnowledgeDoc,
        markNotificationRead,
        markAllNotificationsRead,
        resetDemoData,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used inside WorkspaceProvider");
  }
  return ctx;
}
