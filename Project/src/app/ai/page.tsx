"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  FileText,
  KeyRound,
  ListChecks,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { calcTaskProgress, formatThaiShortDate } from "@/lib/utils";
import { TaskPriority } from "@/types/workspace";

interface ProposedTask {
  title: string;
  description: string;
  departmentId: string;
  priority: TaskPriority;
  dueDate: string;
  subtasks: string[];
  confirmed?: boolean;
}

interface AIMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  modelLabel?: string;
  sources?: Array<{ label: string; href: string }>;
  proposedTask?: ProposedTask;
}

const SUGGESTED_PROMPTS = [
  "พนักงานใหม่ต้องเริ่มทำงานอย่างไร?",
  "งานไหนกำลังติดปัญหา (Blocked) และใครรับผิดชอบ?",
  "สรุปบันทึกการตัดสินใจล่าสุดของทีม",
  "สรุปงานที่ต้องส่งต่อ (Employee Handover)",
  "มีวิธีแก้ปัญหาหรือคู่มือ SOP ที่บันทึกไว้ไหม?",
  "วันนี้ฉันมีงานอะไรที่ต้องทำบ้าง?",
];

const MODEL_OPTIONS = [
  { id: "gemini-3.8-flash", label: "Gemini 3.8 Flash (แนะนำ)" },
  { id: "gemini-3.6-flash", label: "Gemini 3.6 Flash (เสถียร)" },
  { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite (เร็วมาก)" },
  { id: "gemini-3.1-pro-preview", label: "Gemini 3.1 Pro (วิเคราะห์ลึก)" },
  { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash" },
];

export default function AIAssistantPage() {
  const {
    currentUser,
    tasks,
    departments,
    members,
    files,
    messages,
    channels,
    announcements,
    knowledgeDocs,
    projectArchives,
    decisionLogs,
    handovers,
    createTask,
  } = useWorkspace();

  const [chat, setChat] = useState<AIMessage[]>([
    {
      id: "ai-welcome",
      role: "assistant",
      content: `สวัสดีคุณ ${currentUser.name} ครับ! ผมคือ Workspace AI ที่เชื่อมต่อกับ Google Gemini และข้อมูลจริงในบัญชีของคุณ\n\nคุณสามารถถามสรุปงานประจำวัน วิเคราะห์ความคืบหน้าของกลุ่มงาน ค้นหาไฟล์หรือข้อความแชท หรือสั่งให้ Gemini ช่วยวางแผนและแตก Checklist เป็นงานจริงได้ทันที`,
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  // Gemini API Key & Model state
  const [hasServerKey, setHasServerKey] = useState(false);
  const [localApiKey, setLocalApiKey] = useState("");
  const [keyInput, setKeyInput] = useState("");
  const [showKeyPanel, setShowKeyPanel] = useState(false);
  const [selectedModel, setSelectedModel] = useState("gemini-3.8-flash");
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      const savedKey = localStorage.getItem("workspace_gemini_api_key") ?? "";
      if (savedKey) {
        setLocalApiKey(savedKey);
        setKeyInput(savedKey);
      }
    } catch {
      // ignore storage errors
    }

    void fetch("/api/ai/chat")
      .then((r) => r.json())
      .then((res: { hasServerKey?: boolean }) => {
        setHasServerKey(Boolean(res.hasServerKey));
      })
      .catch(() => {
        setHasServerKey(false);
      });
  }, []);

  const isGeminiReady = hasServerKey || Boolean(localApiKey.trim());

  const saveLocalKey = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = keyInput.trim();
    try {
      if (trimmed) {
        localStorage.setItem("workspace_gemini_api_key", trimmed);
      } else {
        localStorage.removeItem("workspace_gemini_api_key");
      }
    } catch {
      // ignore storage errors
    }
    setLocalApiKey(trimmed);
    setShowKeyPanel(false);
    setStatusNotice(
      trimmed ? "บันทึก Gemini API Key สำเร็จ พร้อมใช้งานแล้ว" : "ล้าง Gemini API Key แล้ว"
    );
    setTimeout(() => setStatusNotice(null), 3000);
  };

  // Local fallback if no Gemini key is provided yet
  const buildLocalFallback = (query: string): AIMessage => {
    const q = query.toLowerCase();

    if (
      q.includes("สร้างงาน") ||
      q.includes("ร่างงาน") ||
      q.includes("create task") ||
      q.includes("แตก checklist")
    ) {
      const matchedDept =
        departments.find(
          (d) =>
            q.includes(d.name.toLowerCase()) ||
            q.includes(d.shortName.toLowerCase()) ||
            q.includes((d.category ?? "").toLowerCase())
        ) ?? departments[0];
      return {
        id: `ai-${Date.now()}`,
        role: "assistant",
        content:
          "นี่คือร่างงานและ Checklist เบื้องต้น (โหมดออฟไลน์ — ใส่ Gemini API Key เพื่อให้ Gemini คิดและปรับแต่งละเอียดตามบริบทได้ครับ):",
        proposedTask: {
          title: "งานใหม่ที่ร่างจาก Workspace AI",
          description: `สร้างจากคำสั่ง: "${query}"`,
          departmentId: matchedDept?.id ?? "",
          priority: "High",
          dueDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
          subtasks: [
            "รวบรวมข้อมูลและขอบเขตงาน",
            "ดำเนินการจัดทำฉบับร่างแรก",
            "ตรวจสอบความถูกต้องและส่งงาน",
          ],
        },
      };
    }

    if (q.includes("วันนี้") || q.includes("งานของฉัน") || q.includes("ต้องทำ")) {
      const myActive = tasks.filter(
        (t) =>
          (t.assigneeIds.includes(currentUser.id) ||
            t.createdById === currentUser.id ||
            t.isMyDay) &&
          t.status !== "Completed"
      );
      const lines = myActive.map(
        (t) =>
          `• ${t.code} ${t.title} — ${t.status} (${calcTaskProgress(
            t.subtasks
          )}%) · ส่ง ${formatThaiShortDate(t.dueDate)}`
      );
      return {
        id: `ai-${Date.now()}`,
        role: "assistant",
        content:
          myActive.length > 0
            ? `วันนี้คุณ ${currentUser.name} มีงานค้าง ${myActive.length} รายการ:\n\n${lines.join(
                "\n"
              )}`
            : `วันนี้คุณ ${currentUser.name} ยังไม่มีงานค้างครับ`,
        sources: myActive.slice(0, 3).map((t) => ({
          label: `${t.code} · ${t.title}`,
          href: `/tasks?task=${t.id}`,
        })),
      };
    }

    return {
      id: `ai-${Date.now()}`,
      role: "assistant",
      content: `พบข้อมูลในพื้นที่ของคุณ: ${departments.length} กลุ่มงาน, ${tasks.length} งาน, ${files.length} ไฟล์ และ ${messages.length} ข้อความแชท\n\nกดปุ่ม "ตั้งค่า Gemini Key" มุมขวาบนเพื่อเชื่อมต่อ Google Gemini จริงให้ช่วยสรุป วิเคราะห์ และตอบคำถามอิสระได้ทุกเรื่องครับ`,
      sources: [
        { label: "เปิดบอร์ดงาน", href: "/tasks" },
        { label: "เปิดกลุ่มงานและทีม", href: "/departments" },
      ],
    };
  };

  const buildWorkspaceSnapshot = () => ({
    currentUser: {
      id: currentUser.id,
      name: currentUser.name,
      role: currentUser.role,
      title: currentUser.title,
    },
    groups: departments.map((d) => ({
      id: d.id,
      name: d.name,
      category: d.category,
      customRoles: d.customRoles,
      memberCount: members.filter(
        (m) =>
          m.departmentIds.includes(d.id) || m.primaryDepartmentId === d.id
      ).length,
    })),
    members: members.map((m) => ({
      id: m.id,
      name: m.name,
      role: m.role,
      departmentRoles: m.departmentRoles,
      isOnline: m.isOnline,
    })),
    tasks: tasks.slice(0, 40).map((t) => ({
      id: t.id,
      code: t.code,
      title: t.title,
      description: t.description,
      objective: t.objective,
      blockedReason: t.blockedReason,
      reviewerName: members.find((m) => m.id === t.reviewerId)?.name,
      departmentId: t.departmentId,
      departmentName:
        departments.find((d) => d.id === t.departmentId)?.name ?? "งานส่วนตัว",
      status: t.status,
      priority: t.priority,
      dueDate: t.dueDate,
      progressPercent: calcTaskProgress(t.subtasks),
      assignees: t.assigneeIds
        .map((id) => members.find((m) => m.id === id)?.name)
        .filter(Boolean),
      subtasks: t.subtasks.map((s) => ({ title: s.title, done: s.done })),
    })),
    blockedTasks: tasks
      .filter((t) => t.status === "Blocked")
      .map((t) => ({
        code: t.code,
        title: t.title,
        reason: t.blockedReason || "ยังไม่ระบุสาเหตุ",
        assignees: t.assigneeIds
          .map((id) => members.find((m) => m.id === id)?.name)
          .filter(Boolean),
      })),
    files: files.slice(0, 25).map((f) => ({
      id: f.id,
      name: f.name,
      version: f.currentVersion,
      departmentId: f.departmentId,
      description: f.description,
      uploadedAt: f.uploadedAt,
    })),
    announcements: announcements.slice(0, 15).map((a) => ({
      title: a.title,
      content: a.content,
      category: a.category,
      createdAt: a.createdAt,
    })),
    recentMessages: messages.slice(-25).map((m) => ({
      channel: channels.find((c) => c.id === m.channelId)?.name ?? "chat",
      sender: members.find((u) => u.id === m.senderId)?.name ?? "สมาชิก",
      content: m.content,
      attachment: m.attachment?.name,
      timestamp: m.timestamp,
    })),
    knowledgeDocs: knowledgeDocs.slice(0, 25).map((k) => ({
      title: k.title,
      category: k.category,
      summary: k.summary,
      owner: members.find((m) => m.id === (k.ownerId || k.authorId))?.name,
      approver: members.find((m) => m.id === k.approverId)?.name,
      reviewDate: k.reviewDate,
      content: k.sections.map((s) => s.body).join("\n"),
    })),
    decisionLogs: decisionLogs.slice(0, 20).map((d) => ({
      date: d.date,
      topic: d.topic,
      decision: d.decision,
      reason: d.reason,
      approver: members.find((m) => m.id === d.approverId)?.name,
      team: departments.find((dep) => dep.id === d.departmentId)?.name,
    })),
    handovers: handovers.slice(0, 10).map((h) => ({
      departing: members.find((m) => m.id === h.departingMemberId)?.name,
      successor: members.find((m) => m.id === h.successorMemberId)?.name,
      status: h.status,
      taskCount: h.taskIds.length,
      fileCount: h.fileIds.length,
      notes: h.notes,
      commonIssues: h.commonIssues,
    })),
    projectArchives: projectArchives.slice(0, 10).map((p) => ({
      projectName: p.projectName,
      summary: p.summary,
      keyDecisions: p.keyDecisions,
      completedDate: p.completedDate,
    })),
  });

  const sendPrompt = async (text: string) => {
    const clean = text.trim();
    if (!clean || sending) return;

    const userMsg: AIMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: clean,
    };
    const historySnapshot = chat.slice(-8).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setChat((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: clean,
          history: historySnapshot,
          workspaceContext: buildWorkspaceSnapshot(),
          apiKey: localApiKey || undefined,
          model: selectedModel,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        missingKey?: boolean;
        model?: string;
        error?: string;
        data?: {
          reply: string;
          sources?: Array<{ label: string; href: string }>;
          proposedTask?: ProposedTask | null;
        };
      };

      if (json.ok && json.data) {
        const aiMsg: AIMessage = {
          id: `ai-${Date.now()}`,
          role: "assistant",
          content: json.data.reply,
          modelLabel: json.model || selectedModel,
          sources: json.data.sources ?? [],
          proposedTask: json.data.proposedTask ?? undefined,
        };
        setChat((prev) => [...prev, aiMsg]);
      } else if (json.missingKey) {
        setShowKeyPanel(true);
        const fallback = buildLocalFallback(clean);
        setChat((prev) => [...prev, fallback]);
      } else {
        setChat((prev) => [
          ...prev,
          {
            id: `ai-${Date.now()}`,
            role: "assistant",
            content: `ไม่สามารถเชื่อมต่อ Gemini ได้ในขณะนี้ (${
              json.error ?? "Unknown error"
            })\nกรุณาตรวจสอบ Gemini API Key แล้วลองอีกครั้งครับ`,
          },
        ]);
      }
    } catch {
      const fallback = buildLocalFallback(clean);
      setChat((prev) => [...prev, fallback]);
    } finally {
      setSending(false);
    }
  };

  const confirmProposedTask = (msgId: string, prop: ProposedTask) => {
    createTask({
      title: prop.title,
      description: prop.description,
      departmentId: prop.departmentId || "",
      projectName: "Gemini AI Assistant",
      assigneeIds: [currentUser.id],
      priority: prop.priority || "Medium",
      dueDate:
        prop.dueDate ||
        new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
      subtasks: Array.isArray(prop.subtasks) ? prop.subtasks : [],
    });
    setChat((prev) =>
      prev.map((m) =>
        m.id === msgId && m.proposedTask
          ? { ...m, proposedTask: { ...m.proposedTask, confirmed: true } }
          : m
      )
    );
  };

  return (
    <div className="mx-auto flex h-[calc(100dvh-10.2rem)] max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card sm:rounded-3xl md:h-[calc(100dvh-7.5rem)]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-[#0B1C36] to-[#0D875A] px-5 py-4 text-white sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/15">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-bold sm:text-lg">
                Workspace AI · Google Gemini
              </h1>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  isGeminiReady
                    ? "bg-emerald-400/20 text-emerald-100"
                    : "bg-amber-400/25 text-amber-100"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isGeminiReady ? "bg-emerald-300" : "bg-amber-300"
                  }`}
                />
                {isGeminiReady ? "พร้อมใช้งาน Gemini" : "รอใส่ API Key"}
              </span>
            </div>
            <p className="text-xs text-blue-100">
              อ่านเฉพาะข้อมูลในบัญชีและกลุ่มของคุณ พร้อมช่วยสรุปงานและแตก Checklist อัตโนมัติ
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            className="rounded-full border border-white/25 bg-white/15 px-3 py-1.5 text-xs font-semibold text-white outline-none [&>option]:text-slate-900"
          >
            {MODEL_OPTIONS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowKeyPanel((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/25"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>ตั้งค่า Gemini Key</span>
          </button>

          <button
            type="button"
            onClick={() => setChat((prev) => prev.slice(0, 1))}
            title="เริ่มบทสนทนาใหม่"
            className="rounded-full bg-white/15 p-1.5 text-white transition hover:bg-white/25"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Gemini API Key Setup Drawer */}
      {showKeyPanel && (
        <form
          onSubmit={saveLocalKey}
          className="border-b border-blue-200 bg-blue-50/70 px-5 py-4 sm:px-6"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-slate-900 sm:text-sm">
                เชื่อมต่อ Google Gemini API Key
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                นำคีย์จาก Google AI Studio (ขึ้นต้นด้วย AIza...) มาวางด้านล่าง เพื่อใช้งาน Gemini บนเบราว์เซอร์นี้ทันที หรือให้ผู้ดูแลตั้งค่าตัวแปร GEMINI_API_KEY บนเซิร์ฟเวอร์ / Vercel
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowKeyPanel(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <input
              type="password"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="วาง Gemini API Key (เช่น AIzaSy...)"
              className="min-w-[220px] flex-1 rounded-full border border-slate-200 bg-white px-4 py-2 font-mono text-xs text-slate-900 outline-none focus:border-[#109B68]"
            />
            <button
              type="submit"
              className="rounded-full bg-[#109B68] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0D875A]"
            >
              บันทึก Key
            </button>
          </div>
        </form>
      )}

      {statusNotice && (
        <div className="border-b border-emerald-200 bg-emerald-50 px-5 py-2 text-xs font-semibold text-emerald-800">
          {statusNotice}
        </div>
      )}

      {/* Suggested Prompts */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-slate-100 bg-slate-50 px-5 py-3">
        {SUGGESTED_PROMPTS.map((p) => (
          <button
            key={p}
            type="button"
            disabled={sending}
            onClick={() => void sendPrompt(p)}
            className="shrink-0 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-blue-400 hover:text-blue-700 disabled:opacity-50"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
        {chat.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] space-y-3 rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[78%] ${
                m.role === "user"
                  ? "rounded-tr-sm bg-[#109B68] text-white"
                  : "rounded-tl-sm border border-slate-200 bg-slate-50 text-slate-800"
              }`}
            >
              <p className="whitespace-pre-line">{m.content}</p>

              {/* Proposed Task Confirmation Card */}
              {m.proposedTask && (
                <div className="rounded-2xl border border-blue-200 bg-white p-4 text-slate-800 shadow-xs">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-blue-700">
                    <ListChecks className="h-4 w-4" />
                    <span>ข้อเสนองานใหม่จาก Gemini (รอคุณยืนยัน)</span>
                  </div>
                  <p className="mt-2 text-sm font-bold text-slate-900">
                    {m.proposedTask.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    กลุ่ม:{" "}
                    {departments.find(
                      (d) => d.id === m.proposedTask?.departmentId
                    )?.name ?? "งานส่วนตัว"}{" "}
                    · กำหนดส่ง {formatThaiShortDate(m.proposedTask.dueDate)}
                  </p>
                  {m.proposedTask.subtasks?.length > 0 && (
                    <ul className="mt-2 space-y-1 text-xs text-slate-600">
                      {m.proposedTask.subtasks.map((s, idx) => (
                        <li key={idx}>• {s}</li>
                      ))}
                    </ul>
                  )}

                  {m.proposedTask.confirmed ? (
                    <div className="mt-3 flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>สร้างงานเข้าสู่ระบบเรียบร้อยแล้ว!</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        confirmProposedTask(m.id, m.proposedTask!)
                      }
                      className="mt-3 rounded-full bg-[#109B68] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D875A]"
                    >
                      ยืนยันสร้างงานนี้ในระบบ
                    </button>
                  )}
                </div>
              )}

              {/* Source Links */}
              {m.sources && m.sources.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {m.sources.map((src, idx) => (
                    <Link
                      key={idx}
                      href={src.href}
                      className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                    >
                      <FileText className="h-3 w-3" />
                      <span>{src.label}</span>
                    </Link>
                  ))}
                </div>
              )}

              {m.modelLabel && (
                <p className="text-[10px] text-slate-400">
                  ตอบโดย {m.modelLabel}
                </p>
              )}
            </div>
          </div>
        ))}

        {sending && (
          <div className="flex justify-start">
            <div className="flex items-center gap-2 rounded-2xl rounded-tl-sm border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-600">
              <Loader2 className="h-4 w-4 animate-spin text-[#0D875A]" />
              <span>Gemini กำลังวิเคราะห์ข้อมูลใน WORKSPACE...</span>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendPrompt(input);
        }}
        className="flex items-center gap-2 border-t border-slate-200 bg-slate-50 p-3.5 sm:p-4"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={sending}
          placeholder="ถาม Gemini ได้เลย เช่น สรุปงานค้าง, ช่วยคิดแผนทำสไลด์, หรือสั่งสร้าง Checklist..."
          className="flex-1 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#109B68] disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={sending}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#109B68] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0D875A] disabled:opacity-60 sm:text-sm"
        >
          <Send className="h-3.5 w-3.5" />
          <span>{sending ? "กำลังคิด..." : "ส่ง"}</span>
        </button>
      </form>
    </div>
  );
}
