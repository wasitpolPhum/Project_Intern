"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  FileText,
  ListChecks,
  Send,
  Sparkles,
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
  sources?: Array<{ label: string; href: string }>;
  proposedTask?: ProposedTask;
}

const SUGGESTED_PROMPTS = [
  "วันนี้ฉันมีงานอะไรที่ต้องทำบ้าง?",
  "สรุปว่าทีม Design ทำงานไปถึงไหนแล้ว",
  "มีงานไหนรอตรวจสอบหรือถูกส่งกลับแก้ไขบ้าง?",
  "ค้นหาเอกสารและข้อความเกี่ยวกับกิจกรรม Townhall",
  "ช่วยสร้างงานออกแบบแบนเนอร์โปรโมทกิจกรรมให้ฝ่าย Design",
];

export default function AIAssistantPage() {
  const {
    currentUser,
    tasks,
    departments,
    files,
    messages,
    channels,
    createTask,
  } = useWorkspace();

  const [chat, setChat] = useState<AIMessage[]>([
    {
      id: "ai-welcome",
      role: "assistant",
      content: `สวัสดีคุณ ${currentUser.name} ครับ! ผมคือ Workspace AI ที่เชื่อมต่อกับข้อมูลงาน แชท และคลังเอกสารจริงในระบบของคุณ\n\nคุณสามารถถามสรุปงานประจำวัน ตรวจสอบความคืบหน้าของแต่ละแผนก ค้นหาเอกสารย้อนหลัง หรือสั่งให้ผมช่วยร่างงานและ Checklist (โดยจะให้คุณกดยืนยันก่อนสร้างงานจริงทุกครั้ง) ได้เลยครับ`,
    },
  ]);
  const [input, setInput] = useState("");

  const buildAnswer = (query: string): AIMessage => {
    const q = query.toLowerCase();

    // 1. Create / generate task intent (Ask for confirmation first!)
    if (
      q.includes("สร้างงาน") ||
      q.includes("create task") ||
      q.includes("ออกแบบแบนเนอร์") ||
      q.includes("แตก checklist")
    ) {
      const matchedDept =
        departments.find(
          (d) =>
            q.includes(d.name.toLowerCase()) ||
            q.includes(d.shortName.toLowerCase()) ||
            q.includes((d.category ?? "").toLowerCase())
        ) ?? departments[0];
      const targetDept = matchedDept?.id ?? "";
      const deptName = matchedDept?.name ?? "กลุ่มงานของคุณ";
      return {
        id: `ai-${Date.now()}`,
        role: "assistant",
        content: `ผมได้ร่างรายละเอียดงานและ Checklist อัตโนมัติสำหรับฝ่าย ${deptName} ให้เรียบร้อยครับ กรุณาตรวจสอบและกดยืนยันด้านล่างเพื่อบันทึกเข้าสู่ระบบจริง`,
        proposedTask: {
          title: q.includes("แบนเนอร์")
            ? "ออกแบบแบนเนอร์ประชาสัมพันธ์กิจกรรม"
            : "งานใหม่ที่ร่างจาก Workspace AI",
          description: `สร้างจากคำสั่ง AI โดย ${currentUser.name}: "${query}"`,
          departmentId: targetDept,
          priority: "High",
          dueDate: "2026-12-19",
          subtasks: [
            "สรุปข้อความและขนาดสื่อที่ต้องใช้",
            "ออกแบบ Draft เวอร์ชันแรกตาม Brand Guidelines",
            "ตรวจสอบความถูกต้องและปรับแก้ไข",
            "ส่งงานฉบับ Final เพื่ออนุมัติ",
          ],
        },
      };
    }

    // 2. My tasks today
    if (q.includes("วันนี้") || q.includes("งานของฉัน") || q.includes("ต้องทำ")) {
      const myActive = tasks.filter(
        (t) =>
          (t.assigneeIds.includes(currentUser.id) || t.isMyDay) &&
          t.status !== "Completed"
      );
      const lines = myActive.map(
        (t) =>
          `• ${t.code} ${t.title} — สถานะ: ${t.status} (${calcTaskProgress(
            t.subtasks
          )}%) · ส่ง ${formatThaiShortDate(t.dueDate)}`
      );
      return {
        id: `ai-${Date.now()}`,
        role: "assistant",
        content:
          myActive.length > 0
            ? `วันนี้คุณ ${currentUser.name} มีงานที่เกี่ยวข้อง ${myActive.length} รายการครับ:\n\n${lines.join(
                "\n"
              )}`
            : `วันนี้คุณ ${currentUser.name} ไม่มีงานค้างครับ`,
        sources: myActive.slice(0, 3).map((t) => ({
          label: `${t.code} · ${t.title}`,
          href: `/tasks?task=${t.id}`,
        })),
      };
    }

    // 3. Design or specific department progress
    const matchedDept = departments.find((d) =>
      q.includes(d.name.toLowerCase())
    );
    if (matchedDept || q.includes("แผนก")) {
      const dept = matchedDept ?? departments[1];
      const deptTasks = tasks.filter((t) => t.departmentId === dept.id);
      const lines = deptTasks.map(
        (t) =>
          `• ${t.code} ${t.title} — ${t.status} (${calcTaskProgress(
            t.subtasks
          )}%)`
      );
      return {
        id: `ai-${Date.now()}`,
        role: "assistant",
        content: `สรุปสถานะงานของฝ่าย ${dept.name} (ทั้งหมด ${deptTasks.length} งาน):\n\n${lines.join(
          "\n"
        )}`,
        sources: deptTasks.map((t) => ({
          label: `${t.code}`,
          href: `/tasks?task=${t.id}`,
        })),
      };
    }

    // 4. Review / Revision / Overdue
    if (
      q.includes("ตรวจ") ||
      q.includes("แก้ไข") ||
      q.includes("ล่าช้า") ||
      q.includes("ใกล้ถึงกำหนด")
    ) {
      const attention = tasks.filter(
        (t) =>
          t.status === "Pending Review" ||
          t.status === "Revision Required" ||
          t.dueDate <= "2026-12-16"
      );
      return {
        id: `ai-${Date.now()}`,
        role: "assistant",
        content: `พบงานที่รอตรวจ แก้ไข หรือใกล้กำหนดส่ง ${attention.length} รายการ:\n\n${attention
          .map(
            (t) =>
              `• ${t.code} ${t.title} [${t.status}] · กำหนดส่ง ${formatThaiShortDate(
                t.dueDate
              )}`
          )
          .join("\n")}`,
        sources: attention.map((t) => ({
          label: `${t.code} (${t.status})`,
          href: `/tasks?task=${t.id}`,
        })),
      };
    }

    // 5. Search files & chat history
    const matchedFiles = files.filter(
      (f) =>
        f.name.toLowerCase().includes("townhall") ||
        f.description.includes("กิจกรรม") ||
        q.split(" ").some((w) => w.length > 2 && f.name.toLowerCase().includes(w))
    );
    const matchedMsgs = messages.filter(
      (m) => m.content.includes("กิจกรรม") || m.content.includes("Townhall")
    );

    return {
      id: `ai-${Date.now()}`,
      role: "assistant",
      content: `จากการค้นหาในฐานข้อมูล Workspace พบเอกสารที่เกี่ยวข้อง ${matchedFiles.length} ไฟล์ และข้อความแชท ${matchedMsgs.length} รายการ:\n\nไฟล์:\n${matchedFiles
        .slice(0, 3)
        .map((f) => `• ${f.name} (${f.folder} · V${f.currentVersion})`)
        .join("\n")}\n\nข้อความอ้างอิง:\n${matchedMsgs
        .slice(0, 2)
        .map((m) => {
          const ch = channels.find((c) => c.id === m.channelId);
          return `• #${ch?.name}: "${m.content.slice(0, 70)}..."`;
        })
        .join("\n")}`,
      sources: [
        { label: "เปิด Central File Library", href: "/files" },
        { label: "เปิด Communication Hub", href: "/chat" },
      ],
    };
  };

  const sendPrompt = (text: string) => {
    if (!text.trim()) return;
    const userMsg: AIMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text.trim(),
    };
    const reply = buildAnswer(text.trim());
    setChat((prev) => [...prev, userMsg, reply]);
    setInput("");
  };

  const confirmProposedTask = (msgId: string, prop: ProposedTask) => {
    createTask({
      title: prop.title,
      description: prop.description,
      departmentId: prop.departmentId,
      projectName: "AI Assisted Workspace",
      assigneeIds: [currentUser.id],
      priority: prop.priority,
      dueDate: prop.dueDate,
      subtasks: prop.subtasks,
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
    <div className="mx-auto flex h-[calc(100vh-7.5rem)] max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-gradient-to-r from-[#1E3A8A] to-[#2563EB] px-6 py-4 text-white">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold">Workspace AI Assistant</h1>
            <p className="text-xs text-blue-100">
              ผู้ช่วยอัจฉริยะที่อ่านข้อมูลจริงตามสิทธิ์ของผู้ใช้ พร้อมอ้างอิงแหล่งที่มาทุกคำตอบ
            </p>
          </div>
        </div>
      </div>

      {/* Suggested Prompts */}
      <div className="flex flex-wrap gap-2 border-b border-slate-100 bg-slate-50 px-5 py-3">
        {SUGGESTED_PROMPTS.map((p) => (
          <button
            key={p}
            onClick={() => sendPrompt(p)}
            className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 transition hover:border-blue-400 hover:text-blue-700"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-4 overflow-y-auto p-6">
        {chat.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[82%] space-y-3 rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                m.role === "user"
                  ? "bg-[#1E3A8A] text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-800"
              }`}
            >
              <p className="whitespace-pre-line">{m.content}</p>

              {/* Proposed Task Confirmation Card */}
              {m.proposedTask && (
                <div className="rounded-xl border border-blue-200 bg-white p-4 text-slate-800 shadow-xs">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-blue-700">
                    <ListChecks className="h-4 w-4" />
                    <span>ข้อเสนองานใหม่ (รอคุณยืนยันก่อนสร้างจริง)</span>
                  </div>
                  <p className="mt-2 text-sm font-extrabold text-slate-900">
                    {m.proposedTask.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    แผนก:{" "}
                    {
                      departments.find(
                        (d) => d.id === m.proposedTask?.departmentId
                      )?.name
                    }{" "}
                    · กำหนดส่ง {formatThaiShortDate(m.proposedTask.dueDate)}
                  </p>
                  <ul className="mt-2 space-y-1 text-[11px] text-slate-600">
                    {m.proposedTask.subtasks.map((s, idx) => (
                      <li key={idx}>• {s}</li>
                    ))}
                  </ul>

                  {m.proposedTask.confirmed ? (
                    <div className="mt-3 flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>สร้างงานเข้าสู่ Task Board เรียบร้อยแล้ว!</span>
                    </div>
                  ) : (
                    <button
                      onClick={() => confirmProposedTask(m.id, m.proposedTask!)}
                      className="mt-3 rounded-xl bg-[#1E3A8A] px-4 py-2 text-xs font-bold text-white hover:bg-blue-800"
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
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-50"
                    >
                      <FileText className="h-3 w-3" />
                      <span>{src.label}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendPrompt(input);
        }}
        className="flex items-center gap-2 border-t border-slate-200 bg-slate-50 p-4"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="ถาม Workspace AI เช่น สรุปงานวันนี้, ถามข้อมูลจากไฟล์เก่า, หรือสั่งสร้าง Checklist..."
          className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs outline-none focus:border-blue-600"
        />
        <button
          type="submit"
          className="flex items-center gap-1.5 rounded-xl bg-[#1E3A8A] px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-800"
        >
          <Send className="h-3.5 w-3.5" />
          <span>ถาม AI</span>
        </button>
      </form>
    </div>
  );
}
