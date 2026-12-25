"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  BookOpen,
  CheckSquare,
  FileText,
  GitCommitHorizontal,
  Megaphone,
  MessageSquare,
  Search,
  UserCheck,
  X,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelectTask: (taskId: string) => void;
}

type SearchCategory =
  | "all"
  | "tasks"
  | "messages"
  | "files"
  | "announcements"
  | "knowledge"
  | "decisions";

export function GlobalSearchModal({
  open,
  onClose,
  onSelectTask,
}: GlobalSearchModalProps) {
  const router = useRouter();
  const {
    tasks,
    messages,
    channels,
    files,
    announcements,
    knowledgeDocs,
    projectArchives,
    decisionLogs,
    handovers,
    departments,
    members,
  } = useWorkspace();

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<SearchCategory>("all");
  const [deptFilter, setDeptFilter] = useState<string>("all");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();

    const matchedTasks = tasks.filter((t) => {
      if (deptFilter !== "all" && t.departmentId !== deptFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.projectName.toLowerCase().includes(q)
      );
    });

    const matchedMessages = messages.filter((m) => {
      const ch = channels.find((c) => c.id === m.channelId);
      if (deptFilter !== "all" && ch?.departmentId !== deptFilter) return false;
      if (!q) return true;
      return m.content.toLowerCase().includes(q);
    });

    const matchedFiles = files.filter((f) => {
      if (deptFilter !== "all" && f.departmentId !== deptFilter) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q) ||
        f.folder.toLowerCase().includes(q)
      );
    });

    const matchedAnnouncements = announcements.filter((a) => {
      if (deptFilter !== "all" && a.departmentId && a.departmentId !== deptFilter)
        return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) || a.content.toLowerCase().includes(q)
      );
    });

    const matchedKnowledge = knowledgeDocs.filter((k) => {
      if (deptFilter !== "all" && k.departmentId !== deptFilter) return false;
      if (!q) return true;
      return (
        k.title.toLowerCase().includes(q) || k.summary.toLowerCase().includes(q)
      );
    });

    const matchedArchives = projectArchives.filter((p) => {
      if (deptFilter !== "all" && p.departmentId !== deptFilter) return false;
      if (!q) return true;
      return (
        p.projectName.toLowerCase().includes(q) || p.summary.toLowerCase().includes(q)
      );
    });

    const matchedDecisions = decisionLogs.filter((d) => {
      if (deptFilter !== "all" && d.departmentId && d.departmentId !== deptFilter)
        return false;
      if (!q) return true;
      return (
        d.topic.toLowerCase().includes(q) ||
        d.decision.toLowerCase().includes(q) ||
        (d.reason ?? "").toLowerCase().includes(q)
      );
    });

    const matchedHandovers = handovers.filter((h) => {
      if (deptFilter !== "all" && h.departmentId && h.departmentId !== deptFilter)
        return false;
      if (!q) return true;
      return (
        h.notes.toLowerCase().includes(q) ||
        h.commonIssues.toLowerCase().includes(q) ||
        h.keyContacts.toLowerCase().includes(q)
      );
    });

    return {
      tasks: matchedTasks.slice(0, 6),
      messages: matchedMessages.slice(0, 6),
      files: matchedFiles.slice(0, 6),
      announcements: matchedAnnouncements.slice(0, 4),
      knowledge: matchedKnowledge.slice(0, 4),
      archives: matchedArchives.slice(0, 4),
      decisions: matchedDecisions.slice(0, 4),
      handovers: matchedHandovers.slice(0, 4),
    };
  }, [
    query,
    deptFilter,
    tasks,
    messages,
    channels,
    files,
    announcements,
    knowledgeDocs,
    projectArchives,
    decisionLogs,
    handovers,
  ]);

  if (!open) return null;

  const show = (cat: SearchCategory) => category === "all" || category === cat;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/50 p-4 pt-16 backdrop-blur-sm">
      <div className="flex max-h-[80vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Search Input */}
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-3.5">
          <Search className="h-5 w-5 text-blue-600" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Everything — ค้นหางาน, ข้อความแชทเก่า, ไฟล์เอกสาร, ประกาศ, คลังความรู้..."
            className="flex-1 text-sm text-slate-900 outline-none placeholder:text-slate-400"
          />
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Category & Department Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-5 py-2.5">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "all", label: "ทั้งหมด" },
              { id: "tasks", label: "งาน" },
              { id: "messages", label: "ข้อความแชท" },
              { id: "files", label: "ไฟล์เอกสาร" },
              { id: "announcements", label: "ประกาศ" },
              { id: "knowledge", label: "คู่มือ" },
              { id: "decisions", label: "การตัดสินใจ & ส่งต่อ" },
            ].map((c) => (
              <button
                key={c.id}
                onClick={() => setCategory(c.id as SearchCategory)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  category === c.id
                    ? "bg-[#1E3A8A] text-white"
                    : "bg-white text-slate-600 hover:bg-slate-100"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 outline-none"
          >
            <option value="all">ทุกแผนก</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        {/* Results */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {show("tasks") && results.tasks.length > 0 && (
            <div>
              <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                <CheckSquare className="h-3.5 w-3.5 text-blue-600" />
                งาน (Tasks)
              </h4>
              <div className="space-y-1.5">
                {results.tasks.map((t) => {
                  const dept = departments.find((d) => d.id === t.departmentId);
                  return (
                    <button
                      key={t.id}
                      onClick={() => {
                        onSelectTask(t.id);
                        onClose();
                      }}
                      className="flex w-full items-center justify-between rounded-xl border border-slate-100 bg-white px-3.5 py-2.5 text-left hover:border-blue-300 hover:bg-blue-50/40"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          <span className="mr-2 font-mono text-xs text-slate-400">
                            {t.code}
                          </span>
                          {t.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {dept?.name} · {t.status} · {t.projectName}
                        </p>
                      </div>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        เปิดดูงาน
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {show("messages") && results.messages.length > 0 && (
            <div>
              <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                <MessageSquare className="h-3.5 w-3.5 text-violet-600" />
                ข้อความแชทย้อนหลัง (Chat History)
              </h4>
              <div className="space-y-1.5">
                {results.messages.map((m) => {
                  const ch = channels.find((c) => c.id === m.channelId);
                  const sender = members.find((u) => u.id === m.senderId);
                  return (
                    <button
                      key={m.id}
                      onClick={() => {
                        router.push(`/chat?channel=${m.channelId}`);
                        onClose();
                      }}
                      className="block w-full rounded-xl border border-slate-100 bg-white px-3.5 py-2.5 text-left hover:border-blue-300 hover:bg-blue-50/40"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">
                          #{ch?.name} · {sender?.name}
                        </span>
                        <span className="text-slate-400">{m.timestamp}</span>
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-600">
                        {m.content}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {show("files") && results.files.length > 0 && (
            <div>
              <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                <FileText className="h-3.5 w-3.5 text-emerald-600" />
                คลังเอกสารกลาง (Files)
              </h4>
              <div className="space-y-1.5">
                {results.files.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => {
                      router.push("/files");
                      onClose();
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-slate-100 bg-white px-3.5 py-2.5 text-left hover:border-blue-300 hover:bg-blue-50/40"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{f.name}</p>
                      <p className="text-xs text-slate-500">
                        {f.folder} · V{f.currentVersion} · {f.size}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-blue-600">ดูไฟล์</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {show("announcements") && results.announcements.length > 0 && (
            <div>
              <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                <Megaphone className="h-3.5 w-3.5 text-amber-600" />
                ประกาศ (Announcements)
              </h4>
              <div className="space-y-1.5">
                {results.announcements.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => {
                      router.push("/announcements");
                      onClose();
                    }}
                    className="block w-full rounded-xl border border-slate-100 bg-white px-3.5 py-2.5 text-left hover:border-blue-300 hover:bg-blue-50/40"
                  >
                    <p className="text-sm font-semibold text-slate-900">{a.title}</p>
                    <p className="text-xs text-slate-500">
                      {a.category} · {a.createdAt}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {show("knowledge") &&
            (results.knowledge.length > 0 || results.archives.length > 0) && (
              <div className="space-y-2">
                <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                  <BookOpen className="h-3.5 w-3.5 text-cyan-600" />
                  คลังความรู้ & Project Archive
                </h4>
                {results.knowledge.map((k) => (
                  <button
                    key={k.id}
                    onClick={() => {
                      router.push("/knowledge");
                      onClose();
                    }}
                    className="block w-full rounded-xl border border-slate-100 bg-white px-3.5 py-2.5 text-left hover:border-blue-300 hover:bg-blue-50/40"
                  >
                    <p className="text-sm font-semibold text-slate-900">{k.title}</p>
                    <p className="text-xs text-slate-500">
                      {k.category} · {k.summary}
                    </p>
                  </button>
                ))}
                {results.archives.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      router.push("/knowledge?tab=archive");
                      onClose();
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-slate-100 bg-white px-3.5 py-2.5 text-left hover:border-blue-300 hover:bg-blue-50/40"
                  >
                    <div>
                      <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                        <Archive className="h-3.5 w-3.5 text-slate-500" />
                        {p.projectName}
                      </p>
                      <p className="text-xs text-slate-500">{p.summary}</p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      Archived
                    </span>
                  </button>
                ))}
              </div>
            )}

          {show("decisions") &&
            (results.decisions.length > 0 || results.handovers.length > 0) && (
              <div className="space-y-2">
                <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                  <GitCommitHorizontal className="h-3.5 w-3.5 text-[#109B68]" />
                  บันทึกการตัดสินใจ & ส่งต่องาน (Handover)
                </h4>
                {results.decisions.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => {
                      router.push("/knowledge?tab=decisions");
                      onClose();
                    }}
                    className="block w-full rounded-xl border border-slate-100 bg-white px-3.5 py-2.5 text-left hover:border-emerald-300 hover:bg-emerald-50/40"
                  >
                    <p className="text-sm font-semibold text-slate-900">{d.topic}</p>
                    <p className="text-xs text-[#0D875A]">
                      {d.date} · ข้อสรุป: {d.decision}
                    </p>
                  </button>
                ))}
                {results.handovers.map((h) => {
                  const departing = members.find((m) => m.id === h.departingMemberId);
                  return (
                    <button
                      key={h.id}
                      onClick={() => {
                        router.push("/knowledge?tab=handover");
                        onClose();
                      }}
                      className="block w-full rounded-xl border border-slate-100 bg-white px-3.5 py-2.5 text-left hover:border-emerald-300 hover:bg-emerald-50/40"
                    >
                      <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                        <UserCheck className="h-3.5 w-3.5 text-[#109B68]" />
                        ส่งต่องานจาก {departing?.name ?? "สมาชิก"}
                      </p>
                      <p className="text-xs text-slate-500">
                        งาน {h.taskIds.length} · ไฟล์ {h.fileIds.length} · {h.notes}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
        </div>
      </div>
    </div>
  );
}
