"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import {
  deleteFromStorage,
  ensureUserProfile,
  fetchWorkspaceFromSupabase,
  inferWorkspaceFileType,
  syncDelete,
  syncInsert,
  syncUpdate,
  syncUpsert,
} from "@/lib/supabaseService";
import {
  ActivityLog,
  Announcement,
  CalendarEvent,
  Channel,
  ChatAttachment,
  ChatMessage,
  DecisionLog,
  Department,
  HandoverRecord,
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
  decisionLogs: DecisionLog[];
  handovers: HandoverRecord[];
  notifications: NotificationItem[];
  activityLogs: ActivityLog[];
}

interface NewTaskInput {
  title: string;
  description: string;
  objective?: string;
  reviewerId?: string;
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
  authLoading: boolean;
  supabaseStatus: "local" | "connected" | "unseeded";
  lastSyncedAt: string | null;
  authUserEmail: string | null;
  refreshFromSupabase: () => Promise<void>;
  signInWithSupabase: (email: string, password: string) => Promise<string | null>;
  signUpWithSupabase: (
    email: string,
    password: string,
    fullName: string,
    departmentId: string,
    title: string
  ) => Promise<{ error: string | null; needsEmailConfirm?: boolean }>;
  signOutSupabase: () => Promise<void>;
  updateMemberRole: (userId: string, role: Role) => void;
  addDepartment: (
    name: string,
    shortName: string,
    description: string,
    headId: string,
    category?: string,
    color?: string,
    memberIds?: string[]
  ) => Department;
  updateDepartment: (
    deptId: string,
    patch: {
      name: string;
      shortName: string;
      description: string;
      category: string;
      color: string;
      memberIds?: string[];
    }
  ) => void;
  deleteDepartment: (deptId: string) => void;
  toggleDepartmentMember: (deptId: string, userId: string) => void;
  addGroupRole: (deptId: string, roleName: string) => void;
  removeGroupRole: (deptId: string, roleName: string) => void;
  setMemberGroupRole: (deptId: string, userId: string, groupRole: string) => void;
  joinDepartmentByCode: (
    code: string
  ) => Promise<{ ok: boolean; message: string; deptId?: string }>;
  regenerateJoinCode: (deptId: string) => string;
  createTask: (input: NewTaskInput) => Task;
  updateTaskStatus: (taskId: string, status: TaskStatus) => void;
  updateTaskAssignees: (taskId: string, assigneeIds: string[]) => void;
  updateTaskMeta: (
    taskId: string,
    patch: { objective?: string; reviewerId?: string; blockedReason?: string }
  ) => void;
  updateTaskDetails: (
    taskId: string,
    patch: {
      title?: string;
      description?: string;
      dueDate?: string;
      priority?: TaskPriority;
      departmentId?: string;
      projectName?: string;
    }
  ) => void;
  deleteTask: (taskId: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  addSubtask: (taskId: string, title: string) => void;
  deleteSubtask: (taskId: string, subtaskId: string) => void;
  toggleMyDay: (taskId: string) => void;
  addTaskComment: (taskId: string, content: string) => void;
  submitTaskWork: (
    taskId: string,
    fileName: string,
    notes: string,
    options?: {
      storagePath?: string;
      sizeLabel?: string;
      fileType?: WorkspaceFile["fileType"];
    }
  ) => void;
  reviewTaskSubmission: (
    taskId: string,
    submissionId: string,
    decision: "Approved" | "Revision Required",
    comment: string,
    revisionLabels?: string[]
  ) => void;
  toggleRevisionItem: (taskId: string, submissionId: string, itemId: string) => void;
  ensureDepartmentChannel: (deptId: string) => Promise<Channel | null>;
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
    isPinned: boolean,
    departmentId?: string
  ) => void;
  toggleAcknowledgeAnnouncement: (announcementId: string) => void;
  togglePinAnnouncement: (announcementId: string) => void;
  reactAnnouncement: (announcementId: string) => void;
  addAnnouncementComment: (announcementId: string, content: string) => void;
  deleteAnnouncement: (announcementId: string) => void;
  uploadFile: (
    name: string,
    folder: WorkspaceFile["folder"],
    fileType: WorkspaceFile["fileType"],
    departmentId: string,
    description: string,
    taskId?: string,
    options?: { storagePath?: string; sizeLabel?: string }
  ) => void;
  uploadFileVersion: (
    fileId: string,
    note: string,
    options?: { storagePath?: string; sizeLabel?: string }
  ) => void;
  deleteFile: (fileId: string) => void;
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
    body: string,
    meta?: { ownerId?: string; approverId?: string; reviewDate?: string }
  ) => void;
  deleteKnowledgeDoc: (docId: string) => void;
  addProjectArchive: (input: Omit<ProjectArchive, "id">) => void;
  addDecisionLog: (input: Omit<DecisionLog, "id">) => void;
  deleteDecisionLog: (decisionId: string) => void;
  updateCurrentProfile: (patch: {
    name: string;
    title: string;
    avatarColor: string;
  }) => void;
  createHandover: (input: {
    departingMemberId: string;
    successorMemberId?: string;
    departmentId: string;
    notes: string;
    keyContacts: string;
    commonIssues: string;
    taskIds: string[];
    fileIds: string[];
  }) => void;
  toggleHandoverChecklist: (handoverId: string, itemId: string) => void;
  approveHandover: (handoverId: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
}

function getEmptyState(): WorkspaceState {
  return {
    currentUserId: "",
    members: [],
    departments: [],
    tasks: [],
    channels: [],
    messages: [],
    files: [],
    announcements: [],
    calendarEvents: [],
    knowledgeDocs: [],
    projectArchives: [],
    decisionLogs: [],
    handovers: [],
    notifications: [],
    activityLogs: [],
  };
}

const ORG_HUB_STORAGE_KEY = "workspace_org_hub_v1";

function loadLocalOrgHub(): {
  decisionLogs: DecisionLog[];
  handovers: HandoverRecord[];
  projectArchives: ProjectArchive[];
} {
  if (typeof window === "undefined") {
    return { decisionLogs: [], handovers: [], projectArchives: [] };
  }
  try {
    const raw = window.localStorage.getItem(ORG_HUB_STORAGE_KEY);
    if (!raw) return { decisionLogs: [], handovers: [], projectArchives: [] };
    const parsed = JSON.parse(raw);
    return {
      decisionLogs: Array.isArray(parsed.decisionLogs) ? parsed.decisionLogs : [],
      handovers: Array.isArray(parsed.handovers) ? parsed.handovers : [],
      projectArchives: Array.isArray(parsed.projectArchives) ? parsed.projectArchives : [],
    };
  } catch {
    return { decisionLogs: [], handovers: [], projectArchives: [] };
  }
}

function saveLocalOrgHub(data: {
  decisionLogs: DecisionLog[];
  handovers: HandoverRecord[];
  projectArchives: ProjectArchive[];
}) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ORG_HUB_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<WorkspaceState>(getEmptyState);
  const [isHydrated, setIsHydrated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [supabaseStatus, setSupabaseStatus] = useState<
    "local" | "connected" | "unseeded"
  >("local");
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [authUserEmail, setAuthUserEmail] = useState<string | null>(null);

  const refreshFromSupabase = async (overrideUserId?: string) => {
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
        currentUserId: overrideUserId || prev.currentUserId,
        members: remote.members,
        departments: remote.departments,
        tasks: remote.tasks,
        channels: remote.channels,
        messages: remote.messages,
        files: remote.files,
        announcements: remote.announcements,
        calendarEvents: remote.calendarEvents,
        knowledgeDocs: remote.knowledgeDocs,
        projectArchives:
          remote.projectArchives.length > 0
            ? remote.projectArchives
            : loadLocalOrgHub().projectArchives,
        decisionLogs:
          remote.decisionLogs.length > 0
            ? remote.decisionLogs
            : loadLocalOrgHub().decisionLogs,
        handovers:
          remote.handovers.length > 0
            ? remote.handovers
            : loadLocalOrgHub().handovers,
        notifications: remote.notifications,
        activityLogs: remote.activityLogs,
      }));
    } else {
      setSupabaseStatus("unseeded");
    }
    setIsHydrated(true);
  };

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      setIsHydrated(true);
      return;
    }

    let active = true;

    const loadSession = async () => {
      const { data } = await supabase!.auth.getSession();
      const user = data.session?.user;
      if (!active) return;

      if (user) {
        setAuthUserEmail(user.email ?? null);
        await ensureUserProfile(user);
        await refreshFromSupabase(user.id);
      } else {
        setAuthUserEmail(null);
        setState(getEmptyState());
      }
      setAuthLoading(false);
    };

    void loadSession();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (!active) return;
        const user = session?.user;
        if (user) {
          setAuthUserEmail(user.email ?? null);
          await ensureUserProfile(user);
          await refreshFromSupabase(user.id);
        } else {
          setAuthUserEmail(null);
          setState(getEmptyState());
        }
        setAuthLoading(false);
      }
    );

    const rtChannel = supabase
      .channel("workspace-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tasks" },
        () => void refreshFromSupabase()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "task_subtasks" },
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
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "departments" },
        () => void refreshFromSupabase()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "files" },
        () => void refreshFromSupabase()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "task_comments" },
        () => void refreshFromSupabase()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "knowledge_documents" },
        () => void refreshFromSupabase()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "decision_logs" },
        () => void refreshFromSupabase()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "handovers" },
        () => void refreshFromSupabase()
      )
      .subscribe();

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
      supabase?.removeChannel(rtChannel);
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
    if (data.user) {
      setAuthUserEmail(data.user.email ?? email);
      await ensureUserProfile(data.user);
      await refreshFromSupabase(data.user.id);
    }
    return null;
  };

  const signUpWithSupabase = async (
    email: string,
    password: string,
    fullName: string,
    departmentId: string,
    title: string
  ): Promise<{ error: string | null; needsEmailConfirm?: boolean }> => {
    if (!supabase) return { error: "Supabase ยังไม่ได้ตั้งค่า" };
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          department_id: departmentId,
          title,
        },
      },
    });
    if (error) return { error: error.message };
    if (!data.session) {
      return { error: null, needsEmailConfirm: true };
    }
    if (data.user) {
      setAuthUserEmail(data.user.email ?? email);
      await ensureUserProfile(data.user);
      await refreshFromSupabase(data.user.id);
    }
    return { error: null, needsEmailConfirm: false };
  };

  const signOutSupabase = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setAuthUserEmail(null);
    setState(getEmptyState());
  };

  const currentUser: Member =
    state.members.find((m) => m.id === state.currentUserId) ?? {
      id: state.currentUserId || "me",
      name: authUserEmail?.split("@")[0] ?? "User",
      email: authUserEmail ?? "",
      role: "Admin",
      departmentIds: state.departments[0] ? [state.departments[0].id] : [],
      primaryDepartmentId: state.departments[0]?.id ?? "",
      title: "Team Member",
      initials: (authUserEmail ?? "US").slice(0, 2).toUpperCase(),
      avatarColor: "#1E3A8A",
      isOnline: true,
    };

  const nowLabel = () => {
    const d = new Date();
    return `วันนี้ ${String(d.getHours()).padStart(2, "0")}:${String(
      d.getMinutes()
    ).padStart(2, "0")}`;
  };

  const todayIso = () => new Date().toISOString().slice(0, 10);

  const updateMemberRole = (userId: string, role: Role) => {
    void syncUpdate("profiles", { id: userId }, { role });
    void syncUpdate("workspace_members", { user_id: userId }, { role });
    const log: ActivityLog = {
      id: `log-${Date.now()}`,
      actorId: currentUser.id,
      action: "อัปเดตสิทธิ์สมาชิก",
      detail: `เปลี่ยนสิทธิ์เป็น ${role}`,
      timestamp: nowLabel(),
    };
    void syncInsert("activity_logs", {
      id: log.id,
      workspace_id: "ws-main",
      actor_id: log.actorId,
      action: log.action,
      detail: log.detail,
      timestamp_label: log.timestamp,
    });
    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m.id === userId ? { ...m, role } : m)),
      activityLogs: [log, ...prev.activityLogs],
    }));
  };

  const generateJoinCode = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "TEAM-";
    for (let i = 0; i < 5; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  };

  const addDepartment = (
    name: string,
    shortName: string,
    description: string,
    headId: string,
    category = "ทั่วไป",
    color = "#2563EB",
    memberIds?: string[]
  ): Department => {
    const newId = `dept-${Date.now()}`;
    const joinCode = generateJoinCode();
    const initialMembers = Array.from(
      new Set([currentUser.id, headId, ...(memberIds ?? [])].filter(Boolean))
    );
    const resolvedHeadId = headId || currentUser.id;
    const defaultRoles = [
      "หัวหน้ากลุ่ม",
      "ผู้ประสานงาน",
      "ผู้รับผิดชอบงาน",
      "สมาชิก",
    ];
    const dept: Department = {
      id: newId,
      name: name.trim(),
      shortName: (shortName.trim() || name.trim().slice(0, 3)).toUpperCase().slice(0, 5),
      description: description.trim() || "กลุ่มงานที่กำหนดเอง",
      category,
      joinCode,
      customRoles: defaultRoles,
      color,
      badgeBg: "bg-blue-50",
      badgeText: "text-blue-700",
      headId: resolvedHeadId,
    };
    const ch: Channel = {
      id: `ch-${newId}`,
      name: name.trim().toLowerCase().replace(/\s+/g, "-"),
      kind: "department",
      departmentId: newId,
      description: `ห้องพูดคุยของกลุ่มงาน ${dept.name}`,
      memberIds: initialMembers,
      unreadCount: 0,
    };
    void syncInsert("departments", {
      id: dept.id,
      workspace_id: "ws-main",
      name: dept.name,
      short_name: dept.shortName,
      description: dept.description,
      category: dept.category,
      join_code: joinCode,
      custom_roles: defaultRoles,
      color: dept.color,
      badge_bg: dept.badgeBg,
      badge_text: dept.badgeText,
      head_id: resolvedHeadId,
    }).then(async () => {
      await syncInsert("channels", {
        id: ch.id,
        workspace_id: "ws-main",
        name: ch.name,
        kind: ch.kind,
        department_id: dept.id,
        description: ch.description,
      });
      for (const uid of initialMembers) {
        await syncUpsert("department_members", {
          department_id: dept.id,
          user_id: uid,
          group_role: uid === resolvedHeadId ? "หัวหน้ากลุ่ม" : "สมาชิก",
          is_primary: false,
        });
        await syncUpsert("channel_members", {
          channel_id: ch.id,
          user_id: uid,
        });
      }
    });
    setState((prev) => ({
      ...prev,
      departments: [...prev.departments, dept],
      channels: [...prev.channels, ch],
      members: prev.members.map((m) =>
        initialMembers.includes(m.id) && !m.departmentIds.includes(newId)
          ? {
              ...m,
              departmentIds: [...m.departmentIds, newId],
              departmentRoles: {
                ...(m.departmentRoles ?? {}),
                [newId]: m.id === resolvedHeadId ? "หัวหน้ากลุ่ม" : "สมาชิก",
              },
            }
          : m
      ),
    }));
    return dept;
  };

  const updateDepartment = (
    deptId: string,
    patch: {
      name: string;
      shortName: string;
      description: string;
      category: string;
      color: string;
      memberIds?: string[];
    }
  ) => {
    const cleanName = patch.name.trim();
    const cleanShort = (patch.shortName.trim() || cleanName.slice(0, 3))
      .toUpperCase()
      .slice(0, 5);
    const deptChannel = state.channels.find(
      (c) => c.kind === "department" && c.departmentId === deptId
    );
    void syncUpdate(
      "departments",
      { id: deptId },
      {
        name: cleanName,
        short_name: cleanShort,
        description: patch.description.trim(),
        category: patch.category,
        color: patch.color,
      }
    );
    if (patch.memberIds) {
      const nextIds = Array.from(new Set(patch.memberIds));
      state.members.forEach((m) => {
        const wasIn =
          m.departmentIds.includes(deptId) || m.primaryDepartmentId === deptId;
        const shouldBeIn = nextIds.includes(m.id);
        if (!wasIn && shouldBeIn) {
          void syncUpsert("department_members", {
            department_id: deptId,
            user_id: m.id,
            is_primary: false,
          });
          if (deptChannel) {
            void syncUpsert("channel_members", {
              channel_id: deptChannel.id,
              user_id: m.id,
            });
          }
        } else if (wasIn && !shouldBeIn) {
          void syncDelete("department_members", {
            department_id: deptId,
            user_id: m.id,
          });
          if (deptChannel) {
            void syncDelete("channel_members", {
              channel_id: deptChannel.id,
              user_id: m.id,
            });
          }
        }
      });
    }
    setState((prev) => ({
      ...prev,
      departments: prev.departments.map((d) =>
        d.id === deptId
          ? {
              ...d,
              name: cleanName,
              shortName: cleanShort,
              description: patch.description.trim(),
              category: patch.category,
              color: patch.color,
            }
          : d
      ),
      members: patch.memberIds
        ? prev.members.map((m) => {
            const shouldBeIn = patch.memberIds!.includes(m.id);
            const has = m.departmentIds.includes(deptId);
            if (shouldBeIn && !has) {
              return { ...m, departmentIds: [...m.departmentIds, deptId] };
            }
            if (!shouldBeIn && has) {
              return {
                ...m,
                departmentIds: m.departmentIds.filter((id) => id !== deptId),
              };
            }
            return m;
          })
        : prev.members,
    }));
  };

  const deleteDepartment = (deptId: string) => {
    void syncDelete("departments", { id: deptId });
    setState((prev) => ({
      ...prev,
      departments: prev.departments.filter((d) => d.id !== deptId),
      tasks: prev.tasks.filter((t) => t.departmentId !== deptId),
      channels: prev.channels.filter((c) => c.departmentId !== deptId),
    }));
  };

  const toggleDepartmentMember = (deptId: string, userId: string) => {
    const member = state.members.find((m) => m.id === userId);
    if (!member) return;
    const isIn = member.departmentIds.includes(deptId);
    const deptChannel = state.channels.find(
      (c) => c.kind === "department" && c.departmentId === deptId
    );
    if (isIn) {
      void syncDelete("department_members", {
        department_id: deptId,
        user_id: userId,
      });
      if (deptChannel) {
        void syncDelete("channel_members", {
          channel_id: deptChannel.id,
          user_id: userId,
        });
      }
    } else {
      void syncUpsert("department_members", {
        department_id: deptId,
        user_id: userId,
        is_primary: false,
      });
      if (deptChannel) {
        void syncUpsert("channel_members", {
          channel_id: deptChannel.id,
          user_id: userId,
        });
      }
    }
    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) => {
        if (m.id !== userId) return m;
        return {
          ...m,
          departmentIds: isIn
            ? m.departmentIds.filter((id) => id !== deptId)
            : [...m.departmentIds, deptId],
        };
      }),
    }));
  };

  const joinDepartmentByCode = async (
    code: string
  ): Promise<{ ok: boolean; message: string; deptId?: string }> => {
    const clean = code.trim().toUpperCase();
    if (!clean) return { ok: false, message: "กรุณากรอกรหัสเข้าร่วมกลุ่ม" };

    if (supabase) {
      const { data, error } = await supabase.rpc("join_department_by_code", {
        p_code: clean,
      });
      if (error) {
        return { ok: false, message: error.message };
      }
      const res = (data ?? {}) as {
        ok?: boolean;
        message?: string;
        dept_id?: string;
      };
      if (res.ok) {
        await refreshFromSupabase();
        return {
          ok: true,
          message: res.message ?? "เข้าร่วมกลุ่มสำเร็จแล้ว",
          deptId: res.dept_id,
        };
      }
      return {
        ok: false,
        message: res.message ?? `ไม่พบกลุ่มที่มีรหัส "${clean}"`,
      };
    }

    const target = state.departments.find(
      (d) => (d.joinCode ?? "").toUpperCase() === clean
    );
    if (!target) {
      return { ok: false, message: `ไม่พบกลุ่มที่มีรหัส "${clean}"` };
    }
    return {
      ok: true,
      message: `เข้าร่วมกลุ่ม "${target.name}" สำเร็จแล้ว`,
      deptId: target.id,
    };
  };

  const regenerateJoinCode = (deptId: string): string => {
    const nextCode = generateJoinCode();
    void syncUpdate("departments", { id: deptId }, { join_code: nextCode });
    setState((prev) => ({
      ...prev,
      departments: prev.departments.map((d) =>
        d.id === deptId ? { ...d, joinCode: nextCode } : d
      ),
    }));
    return nextCode;
  };

  const addGroupRole = (deptId: string, roleName: string) => {
    const clean = roleName.trim();
    if (!clean) return;
    const dept = state.departments.find((d) => d.id === deptId);
    if (!dept) return;
    const existing = dept.customRoles ?? [
      "หัวหน้ากลุ่ม",
      "ผู้ประสานงาน",
      "ผู้รับผิดชอบงาน",
      "สมาชิก",
    ];
    if (existing.includes(clean)) return;
    const nextRoles = [...existing, clean];
    void syncUpdate("departments", { id: deptId }, { custom_roles: nextRoles });
    setState((prev) => ({
      ...prev,
      departments: prev.departments.map((d) =>
        d.id === deptId ? { ...d, customRoles: nextRoles } : d
      ),
    }));
  };

  const removeGroupRole = (deptId: string, roleName: string) => {
    const dept = state.departments.find((d) => d.id === deptId);
    if (!dept) return;
    const existing = dept.customRoles ?? ["หัวหน้ากลุ่ม", "สมาชิก"];
    if (existing.length <= 1) return;
    const nextRoles = existing.filter((r) => r !== roleName);
    void syncUpdate("departments", { id: deptId }, { custom_roles: nextRoles });
    setState((prev) => ({
      ...prev,
      departments: prev.departments.map((d) =>
        d.id === deptId ? { ...d, customRoles: nextRoles } : d
      ),
    }));
  };

  const setMemberGroupRole = (
    deptId: string,
    userId: string,
    groupRole: string
  ) => {
    const cleanRole = groupRole.trim() || "สมาชิก";
    void syncUpsert("department_members", {
      department_id: deptId,
      user_id: userId,
      group_role: cleanRole,
      is_primary: false,
    });
    const memberName =
      state.members.find((m) => m.id === userId)?.name ?? "สมาชิก";
    const log: ActivityLog = {
      id: `log-${Date.now()}`,
      actorId: currentUser.id,
      action: "กำหนดตำแหน่งในกลุ่ม",
      detail: `${memberName} → ${cleanRole}`,
      timestamp: nowLabel(),
    };
    void syncInsert("activity_logs", {
      id: log.id,
      workspace_id: "ws-main",
      actor_id: log.actorId,
      action: log.action,
      detail: log.detail,
      timestamp_label: log.timestamp,
    });
    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === userId
          ? {
              ...m,
              departmentIds: m.departmentIds.includes(deptId)
                ? m.departmentIds
                : [...m.departmentIds, deptId],
              departmentRoles: {
                ...(m.departmentRoles ?? {}),
                [deptId]: cleanRole,
              },
            }
          : m
      ),
      activityLogs: [log, ...prev.activityLogs],
    }));
  };

  const createTask = (input: NewTaskInput): Task => {
    const nextNum = 101 + state.tasks.length;
    const newTaskId = `task-${Date.now()}`;
    const start = todayIso();
    const newTask: Task = {
      id: newTaskId,
      code: `TASK-${nextNum}`,
      title: input.title,
      description: input.description,
      objective: input.objective?.trim() || undefined,
      reviewerId: input.reviewerId || undefined,
      departmentId: input.departmentId,
      projectName: input.projectName || "General Operations",
      createdById: currentUser.id,
      assigneeIds: input.assigneeIds.length ? input.assigneeIds : [currentUser.id],
      priority: input.priority,
      status: "To Do",
      startDate: start,
      dueDate: input.dueDate || start,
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
      memberIds: Array.from(new Set([currentUser.id, ...newTask.assigneeIds])),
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
      actorId: currentUser.id,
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
      department_id: newTask.departmentId || null,
      project_name: newTask.projectName,
      title: newTask.title,
      description: newTask.description,
      objective: newTask.objective ?? null,
      reviewer_id: newTask.reviewerId ?? null,
      priority: newTask.priority,
      status: newTask.status,
      start_date: newTask.startDate,
      due_date: newTask.dueDate,
      created_by_id: newTask.createdById,
      source_message_id: newTask.sourceMessageId ?? null,
      source_channel_name: newTask.sourceChannelName ?? null,
      is_my_day: Boolean(newTask.isMyDay),
    }).then(async () => {
      for (const uid of newTask.assigneeIds) {
        await syncInsert("task_assignees", { task_id: newTask.id, user_id: uid });
      }
      for (let idx = 0; idx < newTask.subtasks.length; idx++) {
        const st = newTask.subtasks[idx];
        await syncInsert("task_subtasks", {
          id: st.id,
          task_id: newTask.id,
          title: st.title,
          done: st.done,
          sort_order: idx + 1,
        });
      }
      await syncInsert("channels", {
        id: taskChannel.id,
        workspace_id: "ws-main",
        name: taskChannel.name,
        kind: taskChannel.kind,
        department_id: taskChannel.departmentId || null,
        task_id: taskChannel.taskId,
        description: taskChannel.description,
      });
      await syncUpsert("channel_members", {
        channel_id: taskChannel.id,
        user_id: currentUser.id,
      });
      await syncInsert("calendar_events", {
        id: newCalendarEvent.id,
        workspace_id: "ws-main",
        title: newCalendarEvent.title,
        event_date: newCalendarEvent.date,
        event_time: newCalendarEvent.time,
        event_type: newCalendarEvent.type,
        department_id: newCalendarEvent.departmentId || null,
        task_id: newTask.id,
      });
      await syncInsert("activity_logs", {
        id: newLog.id,
        workspace_id: "ws-main",
        task_id: newLog.taskId,
        actor_id: newLog.actorId,
        action: newLog.action,
        detail: newLog.detail,
        timestamp_label: newLog.timestamp,
      });
      if (input.sourceMessageId) {
        await syncUpdate(
          "messages",
          { id: input.sourceMessageId },
          { linked_task_id: newTaskId }
        );
        await syncInsert("task_message_links", {
          id: `tml-${Date.now()}`,
          workspace_id: "ws-main",
          task_id: newTaskId,
          message_id: input.sourceMessageId,
          created_by_id: currentUser.id,
        });
      }
    });

    return newTask;
  };

  const updateTaskMeta = (
    taskId: string,
    patch: { objective?: string; reviewerId?: string; blockedReason?: string }
  ) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, ...patch } : t
      ),
    }));
    const dbPatch: Record<string, unknown> = {};
    if (patch.objective !== undefined) dbPatch.objective = patch.objective;
    if (patch.reviewerId !== undefined)
      dbPatch.reviewer_id = patch.reviewerId || null;
    if (patch.blockedReason !== undefined)
      dbPatch.blocked_reason = patch.blockedReason;
    if (Object.keys(dbPatch).length > 0) {
      void syncUpdate("tasks", { id: taskId }, dbPatch);
    }
  };

  const updateTaskDetails = (
    taskId: string,
    patch: {
      title?: string;
      description?: string;
      dueDate?: string;
      priority?: TaskPriority;
      departmentId?: string;
      projectName?: string;
    }
  ) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, ...patch } : t
      ),
    }));
    const dbPatch: Record<string, unknown> = {};
    if (patch.title !== undefined) dbPatch.title = patch.title.trim();
    if (patch.description !== undefined) dbPatch.description = patch.description.trim();
    if (patch.dueDate !== undefined) dbPatch.due_date = patch.dueDate;
    if (patch.priority !== undefined) dbPatch.priority = patch.priority;
    if (patch.departmentId !== undefined)
      dbPatch.department_id = patch.departmentId || null;
    if (patch.projectName !== undefined) dbPatch.project_name = patch.projectName;
    if (Object.keys(dbPatch).length > 0) {
      void syncUpdate("tasks", { id: taskId }, dbPatch);
    }
  };

  const deleteTask = (taskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
      calendarEvents: prev.calendarEvents.filter((e) => e.taskId !== taskId),
    }));
    void syncDelete("tasks", { id: taskId });
  };

  const deleteSubtask = (taskId: string, subtaskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? { ...t, subtasks: t.subtasks.filter((s) => s.id !== subtaskId) }
          : t
      ),
    }));
    void syncDelete("task_subtasks", { id: subtaskId });
  };

  const updateTaskStatus = (taskId: string, status: TaskStatus) => {
    const target = state.tasks.find((t) => t.id === taskId);
    if (!target || target.status === status) return;
    void syncUpdate("tasks", { id: taskId }, { status });
    const log: ActivityLog = {
      id: `log-${Date.now()}`,
      taskId,
      actorId: currentUser.id,
      action: "เปลี่ยนสถานะงาน",
      detail: `${target.code} · ${target.status} → ${status}`,
      timestamp: nowLabel(),
    };
    void syncInsert("activity_logs", {
      id: log.id,
      workspace_id: "ws-main",
      task_id: taskId,
      actor_id: log.actorId,
      action: log.action,
      detail: log.detail,
      timestamp_label: log.timestamp,
    });
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, status } : t)),
      activityLogs: [log, ...prev.activityLogs],
    }));
  };

  const updateTaskAssignees = (taskId: string, assigneeIds: string[]) => {
    const target = state.tasks.find((t) => t.id === taskId);
    if (!target) return;
    const nextIds = Array.from(new Set(assigneeIds.filter(Boolean)));
    const names = nextIds
      .map((id) => state.members.find((m) => m.id === id)?.name)
      .filter(Boolean)
      .join(", ");

    void syncDelete("task_assignees", { task_id: taskId }).then(async () => {
      for (const uid of nextIds) {
        await syncInsert("task_assignees", { task_id: taskId, user_id: uid });
      }
    });

    const log: ActivityLog = {
      id: `log-${Date.now()}`,
      taskId,
      actorId: currentUser.id,
      action: "มอบหมายงาน",
      detail: `${target.code} · มอบหมายให้ ${names || "ไม่มีผู้รับผิดชอบ"}`,
      timestamp: nowLabel(),
    };
    void syncInsert("activity_logs", {
      id: log.id,
      workspace_id: "ws-main",
      task_id: taskId,
      actor_id: log.actorId,
      action: log.action,
      detail: log.detail,
      timestamp_label: log.timestamp,
    });

    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, assigneeIds: nextIds } : t
      ),
      activityLogs: [log, ...prev.activityLogs],
    }));
  };

  const toggleSubtask = (taskId: string, subtaskId: string) => {
    const target = state.tasks.find((t) => t.id === taskId);
    if (!target) return;
    const sub = target.subtasks.find((s) => s.id === subtaskId);
    if (!sub) return;
    const updatedSubtasks = target.subtasks.map((s) =>
      s.id === subtaskId ? { ...s, done: !s.done } : s
    );
    const nextStatus: TaskStatus =
      target.status === "To Do" && updatedSubtasks.some((s) => s.done)
        ? "In Progress"
        : target.status;

    void syncUpdate("task_subtasks", { id: subtaskId }, { done: !sub.done });
    if (nextStatus !== target.status) {
      void syncUpdate("tasks", { id: taskId }, { status: nextStatus });
    }
    const log: ActivityLog = {
      id: `log-${Date.now()}`,
      taskId,
      actorId: currentUser.id,
      action: sub.done ? "ยกเลิกการติ๊ก Checklist" : "ติ๊ก Checklist เสร็จสิ้น",
      detail: `${target.code} · ${sub.title}`,
      timestamp: nowLabel(),
    };
    void syncInsert("activity_logs", {
      id: log.id,
      workspace_id: "ws-main",
      task_id: taskId,
      actor_id: log.actorId,
      action: log.action,
      detail: log.detail,
      timestamp_label: log.timestamp,
    });

    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, subtasks: updatedSubtasks, status: nextStatus } : t
      ),
      activityLogs: [log, ...prev.activityLogs],
    }));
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
      author_id: currentUser.id,
      content: content.trim(),
      created_at_label: createdAt,
    });
    const log: ActivityLog = {
      id: `log-${Date.now()}`,
      taskId,
      actorId: currentUser.id,
      action: "แสดงความคิดเห็นในงาน",
      detail: `${target?.code ?? ""} · "${content.trim().slice(0, 48)}"`,
      timestamp: createdAt,
    };
    void syncInsert("activity_logs", {
      id: log.id,
      workspace_id: "ws-main",
      task_id: taskId,
      actor_id: log.actorId,
      action: log.action,
      detail: log.detail,
      timestamp_label: log.timestamp,
    });
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              comments: [
                ...t.comments,
                {
                  id: commentId,
                  authorId: currentUser.id,
                  content: content.trim(),
                  createdAt,
                },
              ],
            }
          : t
      ),
      activityLogs: [log, ...prev.activityLogs],
    }));
  };

  const submitTaskWork = (
    taskId: string,
    fileName: string,
    notes: string,
    options?: {
      storagePath?: string;
      sizeLabel?: string;
      fileType?: WorkspaceFile["fileType"];
    }
  ) => {
    if (!fileName.trim()) return;
    const target = state.tasks.find((t) => t.id === taskId);
    if (!target) return;
    const nextVer = target.submissions.length + 1;
    const subId = `sub-${Date.now()}`;
    const fileId = `file-${Date.now()}`;
    const logId = `log-${Date.now()}`;
    const submittedAt = nowLabel();
    const dept = state.departments.find((d) => d.id === target.departmentId);
    const folder = dept?.name || "ไฟล์ทั่วไป";
    const resolvedSize = options?.sizeLabel || "1.0 MB";
    const fileType = options?.fileType ?? inferWorkspaceFileType(fileName);

    void syncInsert("submissions", {
      id: subId,
      task_id: taskId,
      version: nextVer,
      submitted_by_id: currentUser.id,
      submitted_at_label: submittedAt,
      file_name: fileName.trim(),
      storage_path: options?.storagePath ?? null,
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
      size_label: resolvedSize,
      department_id: target.departmentId || null,
      task_id: taskId,
      uploaded_by_id: currentUser.id,
      uploaded_at_label: submittedAt,
      current_version: nextVer,
      description: `ไฟล์ส่งงานสำหรับ ${target.code} (${dept?.name ?? "ทั่วไป"})`,
      storage_path: options?.storagePath ?? null,
    });
    void syncInsert("file_versions", {
      id: `fv-${Date.now()}`,
      file_id: fileId,
      version: nextVer,
      uploaded_by_id: currentUser.id,
      uploaded_at_label: submittedAt,
      note: notes.trim() || `ส่งงาน ${target.code} V${nextVer}`,
      size_label: resolvedSize,
    });
    void syncInsert("activity_logs", {
      id: logId,
      workspace_id: "ws-main",
      task_id: taskId,
      actor_id: currentUser.id,
      action: `ส่งงานเวอร์ชัน V${nextVer}`,
      detail: `${target.code} · ${fileName.trim()} → รอตรวจสอบ`,
      timestamp_label: submittedAt,
    });

    setState((prev) => {
      const newSubmission = {
        id: subId,
        version: nextVer,
        submittedById: currentUser.id,
        submittedAt,
        fileName: fileName.trim(),
        storagePath: options?.storagePath,
        notes: notes.trim() || `ส่งงานเวอร์ชัน ${nextVer}`,
        status: "Pending Review" as const,
        revisionItems: [],
      };
      const newFile: WorkspaceFile = {
        id: fileId,
        name: fileName.trim(),
        folder,
        fileType,
        size: resolvedSize,
        departmentId: target.departmentId,
        taskId,
        uploadedById: currentUser.id,
        uploadedAt: submittedAt,
        currentVersion: nextVer,
        storagePath: options?.storagePath,
        versions: [
          {
            version: nextVer,
            uploadedById: currentUser.id,
            uploadedAt: submittedAt,
            note: notes.trim() || `ส่งงาน ${target.code} V${nextVer}`,
            size: resolvedSize,
          },
        ],
        description: `ไฟล์ส่งงานสำหรับ ${target.code} (${dept?.name ?? "ทั่วไป"})`,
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
            actorId: currentUser.id,
            action: `ส่งงานเวอร์ชัน V${nextVer}`,
            detail: `${target.code} · ${fileName.trim()} → รอตรวจสอบ`,
            timestamp: submittedAt,
          },
          ...prev.activityLogs,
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
        reviewer_id: currentUser.id,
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

    const log: ActivityLog = {
      id: `log-${Date.now()}`,
      taskId,
      actorId: currentUser.id,
      action: decision === "Approved" ? "อนุมัติและปิดงาน" : "ส่งงานกลับแก้ไข",
      detail: `${target.code} · สถานะเปลี่ยนเป็น ${nextTaskStatus}`,
      timestamp: nowLabel(),
    };
    void syncInsert("activity_logs", {
      id: log.id,
      workspace_id: "ws-main",
      task_id: taskId,
      actor_id: log.actorId,
      action: log.action,
      detail: log.detail,
      timestamp_label: log.timestamp,
    });

    setState((prev) => ({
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
                      reviewerId: currentUser.id,
                      reviewComment: comment.trim(),
                      reviewedAt: nowLabel(),
                      revisionItems: revItems,
                    }
                  : sub
              ),
            }
          : t
      ),
      activityLogs: [log, ...prev.activityLogs],
    }));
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

  const ensureDepartmentChannel = async (
    deptId: string
  ): Promise<Channel | null> => {
    if (!deptId) return null;
    const existing = state.channels.find(
      (c) => c.kind === "department" && c.departmentId === deptId
    );
    if (existing) return existing;

    const dept = state.departments.find((d) => d.id === deptId);
    if (!dept) return null;

    if (supabase) {
      const { data: remoteCh } = await supabase
        .from("channels")
        .select("*")
        .eq("department_id", deptId)
        .eq("kind", "department")
        .maybeSingle();
      if (remoteCh) {
        const mapped: Channel = {
          id: remoteCh.id,
          name: remoteCh.name,
          kind: "department",
          departmentId: remoteCh.department_id ?? deptId,
          description: remoteCh.description ?? "",
          unreadCount: remoteCh.unread_count ?? 0,
          memberIds: state.members
            .filter(
              (m) =>
                m.departmentIds.includes(deptId) ||
                m.primaryDepartmentId === deptId
            )
            .map((m) => m.id),
        };
        setState((prev) => ({
          ...prev,
          channels: prev.channels.some((c) => c.id === mapped.id)
            ? prev.channels
            : [...prev.channels, mapped],
        }));
        return mapped;
      }
    }

    const memberIds = Array.from(
      new Set([
        currentUser.id,
        ...state.members
          .filter(
            (m) =>
              m.departmentIds.includes(deptId) ||
              m.primaryDepartmentId === deptId
          )
          .map((m) => m.id),
      ])
    );
    const created: Channel = {
      id: `ch-${deptId}`,
      name: dept.name.trim().toLowerCase().replace(/\s+/g, "-"),
      kind: "department",
      departmentId: deptId,
      description: `ห้องพูดคุยของกลุ่มงาน ${dept.name}`,
      memberIds,
      unreadCount: 0,
    };

    setState((prev) => ({
      ...prev,
      channels: prev.channels.some((c) => c.id === created.id)
        ? prev.channels
        : [...prev.channels, created],
    }));

    await syncUpsert("channels", {
      id: created.id,
      workspace_id: "ws-main",
      name: created.name,
      kind: created.kind,
      department_id: deptId,
      description: created.description,
    });
    for (const uid of memberIds) {
      await syncUpsert("channel_members", {
        channel_id: created.id,
        user_id: uid,
      });
    }
    return created;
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
      senderId: currentUser.id,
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

    if (attachment) {
      const targetChannel = state.channels.find((c) => c.id === channelId);
      const deptId = targetChannel?.departmentId;
      if (deptId) {
        uploadFile(
          attachment.name,
          "06. Projects",
          inferWorkspaceFileType(attachment.name),
          deptId,
          `แชร์ในห้องแชท ${targetChannel?.name ?? "กลุ่ม"}`,
          targetChannel?.taskId,
          {
            storagePath: attachment.storagePath,
            sizeLabel: attachment.size,
          }
        );
      }
    }
  };

  const togglePinMessage = (messageId: string) => {
    const cur = state.messages.find((m) => m.id === messageId);
    if (cur) {
      void syncUpdate("messages", { id: messageId }, { is_pinned: !cur.isPinned });
    }
    setState((prev) => ({
      ...prev,
      messages: prev.messages.map((m) =>
        m.id === messageId ? { ...m, isPinned: !m.isPinned } : m
      ),
    }));
  };

  const toggleSaveMessage = (messageId: string) => {
    const cur = state.messages.find((m) => m.id === messageId);
    if (cur) {
      void syncUpdate("messages", { id: messageId }, { is_saved: !cur.isSaved });
    }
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
    isPinned: boolean,
    departmentId?: string
  ) => {
    const targetDeptId = departmentId ?? state.departments[0]?.id;
    const newAnn: Announcement = {
      id: `ann-${Date.now()}`,
      category,
      title: title.trim(),
      content: content.trim(),
      authorId: currentUser.id,
      departmentId: targetDeptId,
      createdAt: nowLabel(),
      isPinned,
      acknowledgedByIds: [currentUser.id],
      reactions: 1,
      comments: [],
    };
    setState((prev) => ({
      ...prev,
      announcements: [newAnn, ...prev.announcements],
    }));
    void syncInsert("announcements", {
      id: newAnn.id,
      workspace_id: "ws-main",
      category: newAnn.category,
      title: newAnn.title,
      content: newAnn.content,
      author_id: newAnn.authorId,
      department_id: targetDeptId ?? null,
      created_at_label: newAnn.createdAt,
      is_pinned: newAnn.isPinned,
      reactions: newAnn.reactions,
    }).then(() =>
      syncInsert("announcement_reads", {
        announcement_id: newAnn.id,
        user_id: currentUser.id,
      })
    );
  };

  const toggleAcknowledgeAnnouncement = (announcementId: string) => {
    const existing = state.announcements
      .find((a) => a.id === announcementId)
      ?.acknowledgedByIds.includes(currentUser.id);
    if (existing) {
      void syncDelete("announcement_reads", {
        announcement_id: announcementId,
        user_id: currentUser.id,
      });
    } else {
      void syncInsert("announcement_reads", {
        announcement_id: announcementId,
        user_id: currentUser.id,
      });
    }
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements.map((a) => {
        if (a.id !== announcementId) return a;
        const exists = a.acknowledgedByIds.includes(currentUser.id);
        return {
          ...a,
          acknowledgedByIds: exists
            ? a.acknowledgedByIds.filter((id) => id !== currentUser.id)
            : [...a.acknowledgedByIds, currentUser.id],
        };
      }),
    }));
  };

  const togglePinAnnouncement = (announcementId: string) => {
    const cur = state.announcements.find((a) => a.id === announcementId);
    if (cur) {
      void syncUpdate("announcements", { id: announcementId }, { is_pinned: !cur.isPinned });
    }
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements.map((a) =>
        a.id === announcementId ? { ...a, isPinned: !a.isPinned } : a
      ),
    }));
  };

  const reactAnnouncement = (announcementId: string) => {
    const cur = state.announcements.find((a) => a.id === announcementId);
    if (cur) {
      void syncUpdate(
        "announcements",
        { id: announcementId },
        { reactions: cur.reactions + 1 }
      );
    }
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements.map((a) =>
        a.id === announcementId ? { ...a, reactions: a.reactions + 1 } : a
      ),
    }));
  };

  const addAnnouncementComment = (announcementId: string, content: string) => {
    if (!content.trim()) return;
    const id = `ac-${Date.now()}`;
    const createdAt = nowLabel();
    void syncInsert("announcement_comments", {
      id,
      announcement_id: announcementId,
      author_id: currentUser.id,
      content: content.trim(),
      created_at_label: createdAt,
    });
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements.map((a) =>
        a.id === announcementId
          ? {
              ...a,
              comments: [
                ...a.comments,
                {
                  id,
                  authorId: currentUser.id,
                  content: content.trim(),
                  createdAt,
                },
              ],
            }
          : a
      ),
    }));
  };

  const deleteAnnouncement = (announcementId: string) => {
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements.filter((a) => a.id !== announcementId),
    }));
    void syncDelete("announcements", { id: announcementId });
  };

  const uploadFile = (
    name: string,
    folder: WorkspaceFile["folder"],
    fileType: WorkspaceFile["fileType"],
    departmentId: string,
    description: string,
    taskId?: string,
    options?: { storagePath?: string; sizeLabel?: string }
  ) => {
    const ts = nowLabel();
    const resolvedSize = options?.sizeLabel || "1.0 MB";
    const newFile: WorkspaceFile = {
      id: `file-${Date.now()}`,
      name: name.trim(),
      folder,
      fileType,
      size: resolvedSize,
      departmentId,
      taskId,
      uploadedById: currentUser.id,
      uploadedAt: ts,
      currentVersion: 1,
      description: description.trim() || "อัปโหลดเข้าสู่คลังเอกสารกลาง",
      storagePath: options?.storagePath,
      versions: [
        {
          version: 1,
          uploadedById: currentUser.id,
          uploadedAt: ts,
          note: "อัปโหลดครั้งแรก",
          size: resolvedSize,
        },
      ],
    };
    const log: ActivityLog = {
      id: `log-${Date.now()}`,
      taskId,
      actorId: currentUser.id,
      action: "อัปโหลดไฟล์เข้าคลังกลาง",
      detail: `${name.trim()} (${folder})`,
      timestamp: ts,
    };
    setState((prev) => ({
      ...prev,
      files: [newFile, ...prev.files],
      activityLogs: [log, ...prev.activityLogs],
    }));
    void syncInsert("files", {
      id: newFile.id,
      workspace_id: "ws-main",
      name: newFile.name,
      folder: newFile.folder,
      file_type: newFile.fileType,
      size_label: newFile.size,
      department_id: newFile.departmentId || null,
      task_id: newFile.taskId ?? null,
      uploaded_by_id: newFile.uploadedById,
      uploaded_at_label: newFile.uploadedAt,
      current_version: 1,
      description: newFile.description,
      storage_path: newFile.storagePath ?? null,
    }).then(() =>
      syncInsert("file_versions", {
        id: `fv-${Date.now()}`,
        file_id: newFile.id,
        version: 1,
        uploaded_by_id: newFile.uploadedById,
        uploaded_at_label: ts,
        note: "อัปโหลดครั้งแรก",
        size_label: newFile.size,
      })
    );
    void syncInsert("activity_logs", {
      id: log.id,
      workspace_id: "ws-main",
      task_id: taskId ?? null,
      actor_id: log.actorId,
      action: log.action,
      detail: log.detail,
      timestamp_label: ts,
    });
  };

  const uploadFileVersion = (
    fileId: string,
    note: string,
    options?: { storagePath?: string; sizeLabel?: string }
  ) => {
    const target = state.files.find((f) => f.id === fileId);
    if (!target) return;
    const nextVer = target.currentVersion + 1;
    const ts = nowLabel();
    const nextSize = options?.sizeLabel || target.size;
    const nextStorage = options?.storagePath || target.storagePath;
    void syncUpdate("files", { id: fileId }, {
      current_version: nextVer,
      uploaded_by_id: currentUser.id,
      uploaded_at_label: ts,
      size_label: nextSize,
      ...(options?.storagePath ? { storage_path: options.storagePath } : {}),
    });
    void syncInsert("file_versions", {
      id: `fv-${Date.now()}`,
      file_id: fileId,
      version: nextVer,
      uploaded_by_id: currentUser.id,
      uploaded_at_label: ts,
      note: note.trim() || `อัปเดตเวอร์ชัน V${nextVer}`,
      size_label: nextSize,
    });
    setState((prev) => ({
      ...prev,
      files: prev.files.map((f) => {
        if (f.id !== fileId) return f;
        return {
          ...f,
          currentVersion: nextVer,
          uploadedById: currentUser.id,
          uploadedAt: ts,
          size: nextSize,
          storagePath: nextStorage,
          versions: [
            {
              version: nextVer,
              uploadedById: currentUser.id,
              uploadedAt: ts,
              note: note.trim() || `อัปเดตเวอร์ชัน V${nextVer}`,
              size: nextSize,
            },
            ...f.versions,
          ],
        };
      }),
    }));
  };

  const deleteFile = (fileId: string) => {
    const target = state.files.find((f) => f.id === fileId);
    setState((prev) => ({
      ...prev,
      files: prev.files.filter((f) => f.id !== fileId),
    }));
    void syncDelete("files", { id: fileId });
    if (target?.storagePath) {
      void deleteFromStorage(target.storagePath);
    }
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
      department_id: ev.departmentId || null,
    });
  };

  const addKnowledgeDoc = (
    title: string,
    category: KnowledgeDoc["category"],
    departmentId: string,
    summary: string,
    body: string,
    meta?: { ownerId?: string; approverId?: string; reviewDate?: string }
  ) => {
    const doc: KnowledgeDoc = {
      id: `kb-${Date.now()}`,
      title: title.trim(),
      category,
      departmentId,
      authorId: currentUser.id,
      ownerId: meta?.ownerId || currentUser.id,
      approverId: meta?.approverId || undefined,
      reviewDate: meta?.reviewDate || undefined,
      updatedAt: nowLabel(),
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
      department_id: doc.departmentId || null,
      author_id: doc.authorId,
      owner_id: doc.ownerId ?? null,
      approver_id: doc.approverId ?? null,
      review_date: doc.reviewDate ?? null,
      updated_at_label: doc.updatedAt,
      read_time: doc.readTime,
      summary: doc.summary,
      sections_json: doc.sections,
    });
  };

  const addProjectArchive = (input: Omit<ProjectArchive, "id">) => {
    const rec: ProjectArchive = {
      ...input,
      id: `arch-${Date.now()}`,
    };
    setState((prev) => {
      const nextArchives = [rec, ...prev.projectArchives];
      saveLocalOrgHub({
        decisionLogs: prev.decisionLogs,
        handovers: prev.handovers,
        projectArchives: nextArchives,
      });
      return { ...prev, projectArchives: nextArchives };
    });
    void syncInsert("project_archives", {
      id: rec.id,
      workspace_id: "ws-main",
      project_name: rec.projectName,
      department_id: rec.departmentId || null,
      start_date: rec.startDate,
      completed_date: rec.completedDate,
      lead_id: rec.leadId,
      member_ids: rec.memberIds,
      total_tasks: rec.totalTasks,
      completed_tasks: rec.completedTasks,
      summary: rec.summary,
      key_decisions: rec.keyDecisions,
      deliverables: rec.deliverables,
      chat_highlights: rec.chatHighlights,
    });
  };

  const addDecisionLog = (input: Omit<DecisionLog, "id">) => {
    const rec: DecisionLog = {
      ...input,
      id: `dec-${Date.now()}`,
      createdById: input.createdById || currentUser.id,
    };
    setState((prev) => {
      const nextDecisions = [rec, ...prev.decisionLogs];
      saveLocalOrgHub({
        decisionLogs: nextDecisions,
        handovers: prev.handovers,
        projectArchives: prev.projectArchives,
      });
      return { ...prev, decisionLogs: nextDecisions };
    });
    void syncInsert("decision_logs", {
      id: rec.id,
      workspace_id: "ws-main",
      department_id: rec.departmentId || null,
      task_id: rec.taskId || null,
      date: rec.date,
      topic: rec.topic,
      decision: rec.decision,
      reason: rec.reason ?? null,
      approver_id: rec.approverId || null,
      created_by_id: rec.createdById || null,
    });
  };

  const createHandover = (input: {
    departingMemberId: string;
    successorMemberId?: string;
    departmentId: string;
    notes: string;
    keyContacts: string;
    commonIssues: string;
    taskIds: string[];
    fileIds: string[];
  }) => {
    const checklist = [
      { id: `ho-c1-${Date.now()}`, label: "รวบรวมงานที่รับผิดชอบ", done: input.taskIds.length > 0 },
      { id: `ho-c2-${Date.now()}`, label: "รวบรวมเอกสารและไฟล์สำคัญ", done: input.fileIds.length > 0 },
      { id: `ho-c3-${Date.now()}`, label: "บันทึกความรู้และข้อควรระวัง", done: Boolean(input.commonIssues.trim() || input.keyContacts.trim()) },
      { id: `ho-c4-${Date.now()}`, label: "เลือกผู้รับช่วงงาน", done: Boolean(input.successorMemberId) },
      { id: `ho-c5-${Date.now()}`, label: "ตรวจสอบและอนุมัติการส่งต่อ", done: false },
    ];
    const rec: HandoverRecord = {
      id: `ho-${Date.now()}`,
      departmentId: input.departmentId || undefined,
      departingMemberId: input.departingMemberId,
      successorMemberId: input.successorMemberId || undefined,
      status: "Pending Approval",
      notes: input.notes.trim(),
      keyContacts: input.keyContacts.trim(),
      commonIssues: input.commonIssues.trim(),
      taskIds: input.taskIds,
      fileIds: input.fileIds,
      checklist,
      createdAt: nowLabel(),
    };
    setState((prev) => {
      const nextHandovers = [rec, ...prev.handovers];
      saveLocalOrgHub({
        decisionLogs: prev.decisionLogs,
        handovers: nextHandovers,
        projectArchives: prev.projectArchives,
      });
      return { ...prev, handovers: nextHandovers };
    });
    void syncInsert("handovers", {
      id: rec.id,
      workspace_id: "ws-main",
      department_id: rec.departmentId || null,
      departing_member_id: rec.departingMemberId,
      successor_member_id: rec.successorMemberId || null,
      status: rec.status,
      notes: rec.notes,
      key_contacts: rec.keyContacts,
      common_issues: rec.commonIssues,
      task_ids: rec.taskIds,
      file_ids: rec.fileIds,
      checklist: rec.checklist,
    });
  };

  const toggleHandoverChecklist = (handoverId: string, itemId: string) => {
    setState((prev) => {
      const nextHandovers = prev.handovers.map((h) => {
        if (h.id !== handoverId) return h;
        const checklist = h.checklist.map((c) =>
          c.id === itemId ? { ...c, done: !c.done } : c
        );
        void syncUpdate("handovers", { id: handoverId }, { checklist });
        return { ...h, checklist };
      });
      saveLocalOrgHub({
        decisionLogs: prev.decisionLogs,
        handovers: nextHandovers,
        projectArchives: prev.projectArchives,
      });
      return { ...prev, handovers: nextHandovers };
    });
  };

  const approveHandover = (handoverId: string) => {
    const approvedAt = nowLabel();
    setState((prev) => {
      const nextHandovers = prev.handovers.map((h) => {
        if (h.id !== handoverId) return h;
        const checklist = h.checklist.map((c) => ({ ...c, done: true }));
        void syncUpdate(
          "handovers",
          { id: handoverId },
          {
            status: "Approved",
            checklist,
            approved_by_id: currentUser.id,
            approved_at: approvedAt,
          }
        );
        return {
          ...h,
          status: "Approved" as const,
          checklist,
          approvedById: currentUser.id,
          approvedAt,
        };
      });
      saveLocalOrgHub({
        decisionLogs: prev.decisionLogs,
        handovers: nextHandovers,
        projectArchives: prev.projectArchives,
      });
      return { ...prev, handovers: nextHandovers };
    });
  };

  const deleteKnowledgeDoc = (docId: string) => {
    setState((prev) => ({
      ...prev,
      knowledgeDocs: prev.knowledgeDocs.filter((d) => d.id !== docId),
    }));
    void syncDelete("knowledge_documents", { id: docId });
  };

  const deleteDecisionLog = (decisionId: string) => {
    setState((prev) => {
      const nextDecisions = prev.decisionLogs.filter((d) => d.id !== decisionId);
      saveLocalOrgHub({
        decisionLogs: nextDecisions,
        handovers: prev.handovers,
        projectArchives: prev.projectArchives,
      });
      return { ...prev, decisionLogs: nextDecisions };
    });
    void syncDelete("decision_logs", { id: decisionId });
  };

  const updateCurrentProfile = (patch: {
    name: string;
    title: string;
    avatarColor: string;
  }) => {
    const trimmedName = patch.name.trim() || currentUser.name;
    const trimmedTitle = patch.title.trim() || currentUser.title;
    const initials = trimmedName.replace(/\s+/g, "").slice(0, 2).toUpperCase() || currentUser.initials;
    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === currentUser.id
          ? {
              ...m,
              name: trimmedName,
              title: trimmedTitle,
              avatarColor: patch.avatarColor,
              initials,
            }
          : m
      ),
    }));
    void syncUpdate(
      "profiles",
      { id: currentUser.id },
      {
        name: trimmedName,
        title: trimmedTitle,
        avatar_color: patch.avatarColor,
        initials,
      }
    );
  };

  const markNotificationRead = (id: string) => {
    void syncUpdate("notifications", { id }, { read: true });
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    }));
  };

  const markAllNotificationsRead = () => {
    state.notifications.forEach((n) => {
      if (!n.read) void syncUpdate("notifications", { id: n.id }, { read: true });
    });
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  return (
    <WorkspaceContext.Provider
      value={{
        ...state,
        currentUser,
        isHydrated,
        authLoading,
        supabaseStatus,
        lastSyncedAt,
        authUserEmail,
        refreshFromSupabase,
        signInWithSupabase,
        signUpWithSupabase,
        signOutSupabase,
        updateMemberRole,
        addDepartment,
        updateDepartment,
        deleteDepartment,
        toggleDepartmentMember,
        addGroupRole,
        removeGroupRole,
        setMemberGroupRole,
        joinDepartmentByCode,
        regenerateJoinCode,
        createTask,
        updateTaskStatus,
        updateTaskAssignees,
        updateTaskMeta,
        updateTaskDetails,
        deleteTask,
        toggleSubtask,
        addSubtask,
        deleteSubtask,
        toggleMyDay,
        addTaskComment,
        submitTaskWork,
        reviewTaskSubmission,
        toggleRevisionItem,
        ensureDepartmentChannel,
        sendMessage,
        togglePinMessage,
        toggleSaveMessage,
        markChannelRead,
        createAnnouncement,
        toggleAcknowledgeAnnouncement,
        togglePinAnnouncement,
        reactAnnouncement,
        addAnnouncementComment,
        deleteAnnouncement,
        uploadFile,
        uploadFileVersion,
        deleteFile,
        addCalendarEvent,
        addKnowledgeDoc,
        deleteKnowledgeDoc,
        addProjectArchive,
        addDecisionLog,
        deleteDecisionLog,
        createHandover,
        toggleHandoverChecklist,
        approveHandover,
        updateCurrentProfile,
        markNotificationRead,
        markAllNotificationsRead,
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
