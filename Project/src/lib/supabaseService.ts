import { supabase } from "@/lib/supabase";
import {
  ActivityLog,
  Announcement,
  CalendarEvent,
  Channel,
  ChatMessage,
  DecisionLog,
  Department,
  HandoverRecord,
  KnowledgeDoc,
  Member,
  NotificationItem,
  ProjectArchive,
  Task,
  WorkspaceFile,
} from "@/types/workspace";
import type { User } from "@supabase/supabase-js";

export interface SupabaseHydrationPayload {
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

export interface SupabaseLiveStats {
  latencyMs: number;
  counts: {
    profiles: number;
    departments: number;
    tasks: number;
    messages: number;
    files: number;
    announcements: number;
    activityLogs: number;
  };
  recentTasks: Array<{ id: string; code: string; title: string; status: string }>;
  error?: string;
}

export async function fetchPublicDepartments(): Promise<Department[]> {
  if (!supabase) return [];
  const { data } = await supabase
    .from("departments")
    .select("*")
    .order("name", { ascending: true });
  return (data ?? []).map((d) => ({
    id: d.id,
    name: d.name,
    shortName: d.short_name,
    description: d.description ?? "",
    category: d.category ?? "ทั่วไป",
    joinCode: d.join_code ?? undefined,
    color: d.color,
    badgeBg: d.badge_bg,
    badgeText: d.badge_text,
    headId: d.head_id ?? "",
  }));
}

export async function ensureUserProfile(authUser: User): Promise<void> {
  if (!supabase) return;
  const { data: existing } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", authUser.id)
    .maybeSingle();

  if (existing) return;

  const meta = (authUser.user_metadata ?? {}) as Record<string, string | undefined>;
  const name =
    meta.full_name?.trim() || authUser.email?.split("@")[0] || "Workspace User";
  const title = meta.title?.trim() || "Team Member";
  const initials = name.replace(/\s+/g, "").slice(0, 2).toUpperCase() || "WU";

  const { count } = await supabase
    .from("profiles")
    .select("*", { count: "exact", head: true });
  const role = (count ?? 0) === 0 ? "Admin" : "Member";

  await supabase.from("profiles").upsert({
    id: authUser.id,
    auth_user_id: authUser.id,
    name,
    email: authUser.email ?? `${authUser.id}@workspace.local`,
    role,
    primary_department_id: null,
    title,
    initials,
    avatar_color: "#1E3A8A",
    is_online: true,
  });

  await supabase.from("workspace_members").upsert({
    workspace_id: "ws-main",
    user_id: authUser.id,
    role,
  });
}

export async function getSupabaseLiveStats(): Promise<SupabaseLiveStats | null> {
  if (!supabase) return null;
  const start = performance.now();
  try {
    const [p, d, t, m, f, a, l, recent] = await Promise.all([
      supabase.from("profiles").select("*", { count: "exact", head: true }),
      supabase.from("departments").select("*", { count: "exact", head: true }),
      supabase.from("tasks").select("*", { count: "exact", head: true }),
      supabase.from("messages").select("*", { count: "exact", head: true }),
      supabase.from("files").select("*", { count: "exact", head: true }),
      supabase.from("announcements").select("*", { count: "exact", head: true }),
      supabase.from("activity_logs").select("*", { count: "exact", head: true }),
      supabase
        .from("tasks")
        .select("id, code, title, status")
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

    const firstError =
      p.error || d.error || t.error || m.error || f.error || a.error || l.error;
    if (firstError) {
      return {
        latencyMs: Math.round(performance.now() - start),
        counts: {
          profiles: 0,
          departments: 0,
          tasks: 0,
          messages: 0,
          files: 0,
          announcements: 0,
          activityLogs: 0,
        },
        recentTasks: [],
        error: firstError.message,
      };
    }

    return {
      latencyMs: Math.round(performance.now() - start),
      counts: {
        profiles: p.count ?? 0,
        departments: d.count ?? 0,
        tasks: t.count ?? 0,
        messages: m.count ?? 0,
        files: f.count ?? 0,
        announcements: a.count ?? 0,
        activityLogs: l.count ?? 0,
      },
      recentTasks: (recent.data ?? []) as Array<{
        id: string;
        code: string;
        title: string;
        status: string;
      }>,
    };
  } catch (err) {
    return {
      latencyMs: Math.round(performance.now() - start),
      counts: {
        profiles: 0,
        departments: 0,
        tasks: 0,
        messages: 0,
        files: 0,
        announcements: 0,
        activityLogs: 0,
      },
      recentTasks: [],
      error: err instanceof Error ? err.message : "Unknown connection error",
    };
  }
}

export async function fetchWorkspaceFromSupabase(): Promise<SupabaseHydrationPayload | null> {
  if (!supabase) return null;

  try {
    const [
      profilesRes,
      deptsRes,
      deptMembersRes,
      tasksRes,
      assigneesRes,
      subtasksRes,
      commentsRes,
      submissionsRes,
      revisionsRes,
      channelsRes,
      channelMembersRes,
      messagesRes,
      filesRes,
      fileVersionsRes,
      announcementsRes,
      annReadsRes,
      annCommentsRes,
      eventsRes,
      kbRes,
      archRes,
      notiRes,
      logsRes,
      decisionRes,
      handoverRes,
    ] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: true }),
      supabase.from("departments").select("*").order("name", { ascending: true }),
      supabase.from("department_members").select("*"),
      supabase.from("tasks").select("*").order("created_at", { ascending: false }),
      supabase.from("task_assignees").select("*"),
      supabase.from("task_subtasks").select("*").order("sort_order", { ascending: true }),
      supabase.from("task_comments").select("*").order("created_at", { ascending: true }),
      supabase.from("submissions").select("*").order("version", { ascending: false }),
      supabase.from("revision_items").select("*"),
      supabase.from("channels").select("*").order("created_at", { ascending: true }),
      supabase.from("channel_members").select("*"),
      supabase.from("messages").select("*").order("created_at", { ascending: true }),
      supabase.from("files").select("*").order("created_at", { ascending: false }),
      supabase.from("file_versions").select("*").order("version", { ascending: false }),
      supabase.from("announcements").select("*").order("created_at", { ascending: false }),
      supabase.from("announcement_reads").select("*"),
      supabase.from("announcement_comments").select("*"),
      supabase.from("calendar_events").select("*"),
      supabase.from("knowledge_documents").select("*"),
      supabase.from("project_archives").select("*"),
      supabase.from("notifications").select("*").order("created_at", { ascending: false }),
      supabase.from("activity_logs").select("*").order("created_at", { ascending: false }),
      supabase.from("decision_logs").select("*").order("created_at", { ascending: false }),
      supabase.from("handovers").select("*").order("created_at", { ascending: false }),
    ]);

    if (tasksRes.error || profilesRes.error || deptsRes.error) {
      return null;
    }

    const profiles = profilesRes.data ?? [];
    const depts = deptsRes.data ?? [];
    const deptMembers = deptMembersRes.data ?? [];

    const members: Member[] = profiles.map((p) => {
      const roleMap: Record<string, string> = {};
      deptMembers
        .filter((dm) => dm.user_id === p.id)
        .forEach((dm) => {
          roleMap[dm.department_id] = dm.group_role ?? "สมาชิก";
        });
      return {
        id: p.id,
        name: p.name,
        email: p.email,
        role: p.role,
        primaryDepartmentId: p.primary_department_id ?? depts[0]?.id ?? "",
        departmentIds: deptMembers
          .filter((dm) => dm.user_id === p.id)
          .map((dm) => dm.department_id),
        departmentRoles: roleMap,
        title: p.title ?? "",
        initials: p.initials,
        avatarColor: p.avatar_color ?? "#1E3A8A",
        isOnline: Boolean(p.is_online),
      };
    });

    const departments: Department[] = depts.map((d) => ({
      id: d.id,
      name: d.name,
      shortName: d.short_name,
      description: d.description ?? "",
      category: d.category ?? "ทั่วไป",
      joinCode: d.join_code ?? undefined,
      customRoles:
        Array.isArray(d.custom_roles) && d.custom_roles.length > 0
          ? d.custom_roles
          : ["หัวหน้ากลุ่ม", "ผู้ประสานงาน", "ผู้รับผิดชอบงาน", "สมาชิก"],
      color: d.color,
      badgeBg: d.badge_bg,
      badgeText: d.badge_text,
      headId: d.head_id ?? "",
    }));

    const assignees = assigneesRes.data ?? [];
    const subtasks = subtasksRes.data ?? [];
    const comments = commentsRes.data ?? [];
    const submissions = submissionsRes.data ?? [];
    const revisions = revisionsRes.data ?? [];

    const tasks: Task[] = (tasksRes.data ?? []).map((t) => ({
      id: t.id,
      code: t.code,
      title: t.title,
      description: t.description ?? "",
      objective: t.objective ?? undefined,
      reviewerId: t.reviewer_id ?? undefined,
      blockedReason: t.blocked_reason ?? undefined,
      departmentId: t.department_id ?? "",
      projectName: t.project_name ?? "General Operations",
      createdById: t.created_by_id,
      assigneeIds: assignees.filter((a) => a.task_id === t.id).map((a) => a.user_id),
      priority: t.priority,
      status: t.status,
      startDate: t.start_date,
      dueDate: t.due_date,
      sourceMessageId: t.source_message_id ?? undefined,
      sourceChannelName: t.source_channel_name ?? undefined,
      isMyDay: Boolean(t.is_my_day),
      isRecurring: Boolean(t.is_recurring),
      recurrenceLabel: t.recurrence_label ?? undefined,
      attachmentCount: t.attachment_count ?? 0,
      linkCount: t.link_count ?? 0,
      subtasks: subtasks
        .filter((s) => s.task_id === t.id)
        .map((s) => ({ id: s.id, title: s.title, done: Boolean(s.done) })),
      comments: comments
        .filter((c) => c.task_id === t.id)
        .map((c) => ({
          id: c.id,
          authorId: c.author_id,
          content: c.content,
          createdAt: c.created_at_label,
        })),
      submissions: submissions
        .filter((sub) => sub.task_id === t.id)
        .map((sub) => ({
          id: sub.id,
          version: sub.version,
          submittedById: sub.submitted_by_id,
          submittedAt: sub.submitted_at_label,
          fileName: sub.file_name,
          storagePath: sub.storage_path ?? undefined,
          notes: sub.notes ?? "",
          status: sub.status,
          reviewerId: sub.reviewer_id ?? undefined,
          reviewComment: sub.review_comment ?? undefined,
          reviewedAt: sub.reviewed_at_label ?? undefined,
          revisionItems: revisions
            .filter((r) => r.submission_id === sub.id)
            .map((r) => ({
              id: r.id,
              label: r.label,
              resolved: Boolean(r.resolved),
            })),
        })),
    }));

    const chMembers = channelMembersRes.data ?? [];
    const channels: Channel[] = (channelsRes.data ?? []).map((c) => ({
      id: c.id,
      name: c.name,
      kind: c.kind,
      departmentId: c.department_id ?? undefined,
      taskId: c.task_id ?? undefined,
      description: c.description ?? "",
      unreadCount: c.unread_count ?? 0,
      memberIds: chMembers
        .filter((cm) => cm.channel_id === c.id)
        .map((cm) => cm.user_id),
    }));

    const messages: ChatMessage[] = (messagesRes.data ?? []).map((m) => ({
      id: m.id,
      channelId: m.channel_id,
      senderId: m.sender_id,
      content: m.content,
      timestamp: m.timestamp_label,
      isPinned: Boolean(m.is_pinned),
      isSaved: Boolean(m.is_saved),
      replyToId: m.reply_to_id ?? undefined,
      linkedTaskId: m.linked_task_id ?? undefined,
      attachment: m.attachment_json ?? undefined,
    }));

    const fVersions = fileVersionsRes.data ?? [];
    const files: WorkspaceFile[] = (filesRes.data ?? []).map((f) => ({
      id: f.id,
      name: f.name,
      folder: f.folder,
      fileType: f.file_type,
      size: f.size_label,
      departmentId: f.department_id,
      taskId: f.task_id ?? undefined,
      uploadedById: f.uploaded_by_id,
      uploadedAt: f.uploaded_at_label,
      currentVersion: f.current_version,
      description: f.description ?? "",
      storagePath: f.storage_path ?? undefined,
      versions: fVersions
        .filter((v) => v.file_id === f.id)
        .map((v) => ({
          version: v.version,
          uploadedById: v.uploaded_by_id,
          uploadedAt: v.uploaded_at_label,
          note: v.note,
          size: v.size_label,
        })),
    }));

    const annReads = annReadsRes.data ?? [];
    const annComments = annCommentsRes.data ?? [];
    const announcements: Announcement[] = (announcementsRes.data ?? []).map((a) => ({
      id: a.id,
      category: a.category,
      title: a.title,
      content: a.content,
      authorId: a.author_id,
      departmentId: a.department_id ?? undefined,
      createdAt: a.created_at_label,
      isPinned: Boolean(a.is_pinned),
      reactions: a.reactions ?? 0,
      acknowledgedByIds: annReads
        .filter((r) => r.announcement_id === a.id)
        .map((r) => r.user_id),
      comments: annComments
        .filter((c) => c.announcement_id === a.id)
        .map((c) => ({
          id: c.id,
          authorId: c.author_id,
          content: c.content,
          createdAt: c.created_at_label,
        })),
    }));

    const calendarEvents: CalendarEvent[] = (eventsRes.data ?? []).map((e) => ({
      id: e.id,
      title: e.title,
      date: e.event_date,
      time: e.event_time,
      type: e.event_type,
      departmentId: e.department_id,
      taskId: e.task_id ?? undefined,
    }));

    const knowledgeDocs: KnowledgeDoc[] = (kbRes.data ?? []).map((k) => ({
      id: k.id,
      title: k.title,
      category: k.category,
      departmentId: k.department_id,
      authorId: k.author_id,
      ownerId: k.owner_id ?? undefined,
      approverId: k.approver_id ?? undefined,
      reviewDate: k.review_date ?? undefined,
      updatedAt: k.updated_at_label,
      readTime: k.read_time,
      summary: k.summary,
      sections: Array.isArray(k.sections_json) ? k.sections_json : [],
    }));

    const projectArchives: ProjectArchive[] = (archRes.data ?? []).map((p) => ({
      id: p.id,
      projectName: p.project_name,
      departmentId: p.department_id,
      startDate: p.start_date,
      completedDate: p.completed_date,
      leadId: p.lead_id,
      memberIds: p.member_ids ?? [],
      totalTasks: p.total_tasks ?? 0,
      completedTasks: p.completed_tasks ?? 0,
      summary: p.summary,
      keyDecisions: p.key_decisions ?? [],
      deliverables: p.deliverables ?? [],
      chatHighlights: p.chat_highlights ?? [],
    }));

    const notifications: NotificationItem[] = (notiRes.data ?? []).map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      kind: n.kind,
      timestamp: n.timestamp_label,
      read: Boolean(n.read),
      href: n.href,
    }));

    const activityLogs: ActivityLog[] = (logsRes.data ?? []).map((l) => ({
      id: l.id,
      taskId: l.task_id ?? undefined,
      actorId: l.actor_id,
      action: l.action,
      detail: l.detail ?? undefined,
      timestamp: l.timestamp_label,
    }));

    const decisionLogs: DecisionLog[] = decisionRes.error
      ? []
      : (decisionRes.data ?? []).map((d) => ({
          id: d.id,
          departmentId: d.department_id ?? undefined,
          taskId: d.task_id ?? undefined,
          date: d.date,
          topic: d.topic,
          decision: d.decision,
          reason: d.reason ?? undefined,
          approverId: d.approver_id ?? undefined,
          createdById: d.created_by_id ?? undefined,
        }));

    const handovers: HandoverRecord[] = handoverRes.error
      ? []
      : (handoverRes.data ?? []).map((h) => ({
          id: h.id,
          departmentId: h.department_id ?? undefined,
          departingMemberId: h.departing_member_id,
          successorMemberId: h.successor_member_id ?? undefined,
          status: h.status ?? "Draft",
          notes: h.notes ?? "",
          keyContacts: h.key_contacts ?? "",
          commonIssues: h.common_issues ?? "",
          taskIds: Array.isArray(h.task_ids) ? h.task_ids : [],
          fileIds: Array.isArray(h.file_ids) ? h.file_ids : [],
          checklist: Array.isArray(h.checklist) ? h.checklist : [],
          approvedById: h.approved_by_id ?? undefined,
          approvedAt: h.approved_at ?? undefined,
          createdAt: h.created_at ?? undefined,
        }));

    return {
      members,
      departments,
      tasks,
      channels,
      messages,
      files,
      announcements,
      calendarEvents,
      knowledgeDocs,
      projectArchives,
      decisionLogs,
      handovers,
      notifications,
      activityLogs,
    };
  } catch {
    return null;
  }
}

export async function syncInsert(table: string, row: Record<string, unknown>) {
  if (!supabase) return;
  const { error } = await supabase.from(table).insert(row);
  if (error) {
    console.error(`[Supabase insert ${table}]`, error.message);
  }
}

export async function syncUpsert(table: string, row: Record<string, unknown>) {
  if (!supabase) return;
  const { error } = await supabase.from(table).upsert(row);
  if (error) {
    console.error(`[Supabase upsert ${table}]`, error.message);
  }
}

export async function syncUpdate(
  table: string,
  match: Record<string, unknown>,
  patch: Record<string, unknown>
) {
  if (!supabase) return;
  const { error } = await supabase.from(table).update(patch).match(match);
  if (error) {
    console.error(`[Supabase update ${table}]`, error.message);
  }
}

export async function syncDelete(table: string, match: Record<string, unknown>) {
  if (!supabase) return;
  const { error } = await supabase.from(table).delete().match(match);
  if (error) {
    console.error(`[Supabase delete ${table}]`, error.message);
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function inferWorkspaceFileType(
  fileName: string
): WorkspaceFile["fileType"] {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".xlsx") || lower.endsWith(".xls") || lower.endsWith(".csv"))
    return "xlsx";
  if (lower.endsWith(".docx") || lower.endsWith(".doc")) return "docx";
  if (lower.endsWith(".pptx") || lower.endsWith(".ppt")) return "pptx";
  if (lower.endsWith(".fig")) return "fig";
  if (
    lower.endsWith(".png") ||
    lower.endsWith(".jpg") ||
    lower.endsWith(".jpeg") ||
    lower.endsWith(".webp") ||
    lower.endsWith(".gif")
  )
    return "png";
  return "pdf";
}

export type StorageUploadResult =
  | {
      ok: true;
      storagePath: string;
      sizeLabel: string;
      fileType: WorkspaceFile["fileType"];
    }
  | { ok: false; error: string };

export async function uploadBinaryToStorageDetailed(
  file: File,
  folderPrefix = "groups"
): Promise<StorageUploadResult> {
  if (!supabase) {
    return { ok: false, error: "ยังไม่ได้เชื่อมต่อ Supabase Storage" };
  }
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) {
    return { ok: false, error: "กรุณาเข้าสู่ระบบใหม่ก่อนอัปโหลดไฟล์" };
  }
  const extMatch = file.name.match(/(\.[a-zA-Z0-9]{1,8})$/);
  const ext = extMatch ? extMatch[1].toLowerCase() : "";
  const base = file.name
    .slice(0, ext ? -ext.length : undefined)
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 60);
  const safeName = `${base || "file"}${ext}`;
  const storagePath = `${folderPrefix}/${Date.now()}_${safeName}`;
  const { error } = await supabase.storage
    .from("workspace-files")
    .upload(storagePath, file, {
      upsert: true,
      contentType: file.type || undefined,
    });
  if (error) {
    console.error("[Supabase storage upload]", error.message);
    return {
      ok: false,
      error: `อัปโหลดไฟล์ไม่สำเร็จ: ${error.message}`,
    };
  }
  return {
    ok: true,
    storagePath,
    sizeLabel: formatFileSize(file.size),
    fileType: inferWorkspaceFileType(file.name),
  };
}

export async function uploadBinaryToStorage(
  file: File,
  folderPrefix = "groups"
): Promise<{
  storagePath: string;
  sizeLabel: string;
  fileType: WorkspaceFile["fileType"];
} | null> {
  const res = await uploadBinaryToStorageDetailed(file, folderPrefix);
  if (!res.ok) return null;
  return {
    storagePath: res.storagePath,
    sizeLabel: res.sizeLabel,
    fileType: res.fileType,
  };
}

export async function deleteFromStorage(storagePath?: string): Promise<void> {
  if (!supabase || !storagePath) return;
  const { error } = await supabase.storage
    .from("workspace-files")
    .remove([storagePath]);
  if (error) {
    console.error("[Supabase storage delete]", error.message);
  }
}

export async function downloadFromStorage(
  storagePath: string,
  fileName: string
): Promise<boolean> {
  if (!supabase || !storagePath) return false;
  const { data, error } = await supabase.storage
    .from("workspace-files")
    .download(storagePath);
  if (!error && data) {
    const url = URL.createObjectURL(data);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName || "download";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return true;
  }
  const { data: signed } = await supabase.storage
    .from("workspace-files")
    .createSignedUrl(storagePath, 120);
  if (signed?.signedUrl) {
    window.open(signed.signedUrl, "_blank", "noopener,noreferrer");
    return true;
  }
  return false;
}
