import { Subtask, TaskPriority, TaskStatus } from "@/types/workspace";

export function calcTaskProgress(subtasks: Subtask[]): number {
  if (!subtasks || subtasks.length === 0) return 0;
  const completed = subtasks.filter((s) => s.done).length;
  return Math.round((completed / subtasks.length) * 100);
}

export function getStatusStyle(status: TaskStatus): {
  bg: string;
  text: string;
  dot: string;
  border: string;
} {
  switch (status) {
    case "To Do":
      return {
        bg: "bg-slate-100",
        text: "text-slate-700",
        dot: "bg-slate-400",
        border: "border-slate-200",
      };
    case "In Progress":
      return {
        bg: "bg-blue-50",
        text: "text-blue-700",
        dot: "bg-blue-600",
        border: "border-blue-200",
      };
    case "Pending Review":
      return {
        bg: "bg-amber-50",
        text: "text-amber-700",
        dot: "bg-amber-500",
        border: "border-amber-200",
      };
    case "Revision Required":
      return {
        bg: "bg-rose-50",
        text: "text-rose-700",
        dot: "bg-rose-500",
        border: "border-rose-200",
      };
    case "Blocked":
      return {
        bg: "bg-rose-50",
        text: "text-rose-700",
        dot: "bg-rose-600",
        border: "border-rose-200",
      };
    case "Completed":
      return {
        bg: "bg-emerald-50",
        text: "text-emerald-700",
        dot: "bg-emerald-600",
        border: "border-emerald-200",
      };
    case "On Hold":
      return {
        bg: "bg-purple-50",
        text: "text-purple-700",
        dot: "bg-purple-500",
        border: "border-purple-200",
      };
  }
}

export function getPriorityStyle(priority: TaskPriority): string {
  switch (priority) {
    case "High":
      return "bg-rose-50 text-rose-700 border-rose-200";
    case "Medium":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "Low":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
  }
}

export function formatThaiShortDate(isoDate: string): string {
  if (!isoDate) return "-";
  const months = [
    "ม.ค.",
    "ก.พ.",
    "มี.ค.",
    "เม.ย.",
    "พ.ค.",
    "มิ.ย.",
    "ก.ค.",
    "ส.ค.",
    "ก.ย.",
    "ต.ค.",
    "พ.ย.",
    "ธ.ค.",
  ];
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const day = parseInt(parts[2], 10);
  const monthIdx = parseInt(parts[1], 10) - 1;
  return `${day} ${months[monthIdx] ?? parts[1]}`;
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

/** Local YYYY-MM-DD for today. */
export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Local YYYY-MM-DD offset from today (default +3 days). */
export function getDefaultDueDateIso(offsetDays = 3): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + offsetDays);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Parses Thai relative dates (e.g., วันนี้, พรุ่งนี้, วันศุกร์) into YYYY-MM-DD. */
export function parseThaiRelativeDate(text: string): string | null {
  if (!text) return null;
  const now = new Date();
  const toIso = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };
  if (text.includes("วันนี้")) return toIso(now);
  if (text.includes("พรุ่งนี้")) {
    const next = new Date(now);
    next.setDate(now.getDate() + 1);
    return toIso(next);
  }
  if (text.includes("มะรืน")) {
    const next = new Date(now);
    next.setDate(now.getDate() + 2);
    return toIso(next);
  }
  const dayMap: Array<[RegExp, number]> = [
    [/วันอาทิตย์/, 0],
    [/วันจันทร์/, 1],
    [/วันอังคาร/, 2],
    [/วันพุธ/, 3],
    [/วันพฤหัส(บดี)?/, 4],
    [/วันศุกร์/, 5],
    [/วันเสาร์/, 6],
  ];
  for (const [re, targetDow] of dayMap) {
    if (re.test(text)) {
      const diff = (targetDow - now.getDay() + 7) % 7 || 7;
      const next = new Date(now);
      next.setDate(now.getDate() + diff);
      return toIso(next);
    }
  }
  return null;
}
