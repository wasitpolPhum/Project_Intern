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
