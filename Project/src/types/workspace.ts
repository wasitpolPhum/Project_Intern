export type Role = "Admin" | "Department Head" | "Manager" | "Member" | "Viewer";

export type TaskStatus =
  | "To Do"
  | "In Progress"
  | "Pending Review"
  | "Revision Required"
  | "Blocked"
  | "Completed"
  | "On Hold";

export type TaskPriority = "High" | "Medium" | "Low";

export interface Member {
  id: string;
  name: string;
  email: string;
  role: Role;
  departmentIds: string[];
  departmentRoles?: Record<string, string>;
  primaryDepartmentId: string;
  title: string;
  initials: string;
  avatarColor: string;
  isOnline: boolean;
}

export interface Department {
  id: string;
  name: string;
  shortName: string;
  description: string;
  category?: string;
  joinCode?: string;
  customRoles?: string[];
  color: string;
  badgeBg: string;
  badgeText: string;
  headId: string;
}

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface RevisionItem {
  id: string;
  label: string;
  resolved: boolean;
}

export interface Submission {
  id: string;
  version: number;
  submittedById: string;
  submittedAt: string;
  fileName: string;
  notes: string;
  status: "Pending Review" | "Approved" | "Revision Required";
  reviewerId?: string;
  reviewComment?: string;
  reviewedAt?: string;
  revisionItems: RevisionItem[];
}

export interface TaskComment {
  id: string;
  authorId: string;
  content: string;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  taskId?: string;
  actorId: string;
  action: string;
  detail?: string;
  timestamp: string;
}

export interface Task {
  id: string;
  code: string;
  title: string;
  description: string;
  objective?: string;
  reviewerId?: string;
  blockedReason?: string;
  departmentId: string;
  projectName: string;
  createdById: string;
  assigneeIds: string[];
  priority: TaskPriority;
  status: TaskStatus;
  startDate: string;
  dueDate: string;
  subtasks: Subtask[];
  comments: TaskComment[];
  submissions: Submission[];
  sourceMessageId?: string;
  sourceChannelName?: string;
  isMyDay?: boolean;
  isRecurring?: boolean;
  recurrenceLabel?: string;
  attachmentCount: number;
  linkCount: number;
}

export type ChannelKind = "organization" | "department" | "dm" | "task";

export interface Channel {
  id: string;
  name: string;
  kind: ChannelKind;
  departmentId?: string;
  taskId?: string;
  description: string;
  memberIds: string[];
  unreadCount: number;
}

export interface ChatAttachment {
  name: string;
  size: string;
  type: "pdf" | "doc" | "xls" | "ppt" | "img" | "link";
  storagePath?: string;
}

export interface ChatMessage {
  id: string;
  channelId: string;
  senderId: string;
  content: string;
  timestamp: string;
  isPinned?: boolean;
  isSaved?: boolean;
  replyToId?: string;
  linkedTaskId?: string;
  attachment?: ChatAttachment;
}

export interface FileVersion {
  version: number;
  uploadedById: string;
  uploadedAt: string;
  note: string;
  size: string;
}

export interface WorkspaceFile {
  id: string;
  name: string;
  folder:
    | "01. Organization"
    | "02. Marketing"
    | "03. Design"
    | "04. Finance"
    | "05. Operations"
    | "06. Projects";
  fileType: "pdf" | "docx" | "xlsx" | "pptx" | "fig" | "png";
  size: string;
  departmentId: string;
  taskId?: string;
  uploadedById: string;
  uploadedAt: string;
  currentVersion: number;
  versions: FileVersion[];
  description: string;
  storagePath?: string;
}

export interface AnnouncementComment {
  id: string;
  authorId: string;
  content: string;
  createdAt: string;
}

export interface Announcement {
  id: string;
  category: "General" | "SOP Updates" | "Policy Updates" | "New Hire" | "Training";
  title: string;
  content: string;
  authorId: string;
  departmentId?: string;
  createdAt: string;
  isPinned: boolean;
  acknowledgedByIds: string[];
  reactions: number;
  comments: AnnouncementComment[];
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  type: "deadline" | "meeting" | "event";
  departmentId: string;
  taskId?: string;
}

export interface KnowledgeDoc {
  id: string;
  title: string;
  category:
    | "SOP"
    | "FAQ"
    | "Troubleshooting"
    | "Onboarding"
    | "Playbook"
    | "Policy";
  departmentId: string;
  authorId: string;
  ownerId?: string;
  approverId?: string;
  reviewDate?: string;
  updatedAt: string;
  readTime: string;
  summary: string;
  sections: { heading: string; body: string }[];
}

export interface DecisionLog {
  id: string;
  departmentId?: string;
  taskId?: string;
  date: string;
  topic: string;
  decision: string;
  reason?: string;
  approverId?: string;
  createdById?: string;
}

export interface HandoverChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface HandoverRecord {
  id: string;
  departmentId?: string;
  departingMemberId: string;
  successorMemberId?: string;
  status: "Draft" | "Pending Approval" | "Approved";
  notes: string;
  keyContacts: string;
  commonIssues: string;
  taskIds: string[];
  fileIds: string[];
  checklist: HandoverChecklistItem[];
  approvedById?: string;
  approvedAt?: string;
  createdAt?: string;
}

export interface ProjectArchive {
  id: string;
  projectName: string;
  departmentId: string;
  startDate: string;
  completedDate: string;
  leadId: string;
  memberIds: string[];
  totalTasks: number;
  completedTasks: number;
  summary: string;
  keyDecisions: string[];
  deliverables: string[];
  chatHighlights: string[];
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  kind: "task" | "review" | "chat" | "announcement" | "deadline";
  timestamp: string;
  read: boolean;
  href: string;
}

export interface TaskTemplate {
  id: string;
  name: string;
  departmentId: string;
  priority: TaskPriority;
  description: string;
  subtasks: string[];
}
