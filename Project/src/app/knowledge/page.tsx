"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Archive,
  BookOpen,
  CheckCircle2,
  FileText,
  MessageSquare,
  Plus,
  Search,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { KnowledgeDoc } from "@/types/workspace";

function KnowledgeInner() {
  const searchParams = useSearchParams();
  const {
    knowledgeDocs,
    projectArchives,
    departments,
    members,
    addKnowledgeDoc,
  } = useWorkspace();

  const [tab, setTab] = useState<"kb" | "archive">("kb");
  const [search, setSearch] = useState("");
  const [selectedDocId, setSelectedDocId] = useState(knowledgeDocs[0]?.id ?? "");
  const [showAdd, setShowAdd] = useState(false);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<KnowledgeDoc["category"]>("SOP");
  const [deptId, setDeptId] = useState(departments[0]?.id ?? "");
  const [summary, setSummary] = useState("");
  const [body, setBody] = useState("");

  useEffect(() => {
    if (searchParams.get("tab") === "archive") setTab("archive");
  }, [searchParams]);

  useEffect(() => {
    if ((!deptId || !departments.some((d) => d.id === deptId)) && departments[0]) {
      setDeptId(departments[0].id);
    }
  }, [departments, deptId]);

  const filteredDocs = knowledgeDocs.filter((d) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      d.title.toLowerCase().includes(q) || d.summary.toLowerCase().includes(q)
    );
  });

  const activeDoc =
    filteredDocs.find((d) => d.id === selectedDocId) ?? filteredDocs[0] ?? null;

  const handleAddDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    addKnowledgeDoc(
      title,
      category,
      deptId,
      summary || title,
      body
    );
    setTitle("");
    setSummary("");
    setBody("");
    setShowAdd(false);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            Workspace / Organization Work History
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
            คลังความรู้องค์กร & Project Archive
          </h1>
          <p className="text-sm text-slate-500">
            สมาชิกใหม่สามารถศึกษางานเก่า SOP และสรุปโครงการที่ผ่านมาได้ทันทีโดยไม่ต้องถามย้อนหลังในแชท
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setTab("kb")}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${
              tab === "kb"
                ? "bg-[#1E3A8A] text-white"
                : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>Knowledge Base ({knowledgeDocs.length})</span>
          </button>
          <button
            onClick={() => setTab("archive")}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${
              tab === "archive"
                ? "bg-[#1E3A8A] text-white"
                : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            <Archive className="h-4 w-4" />
            <span>Project Archive ({projectArchives.length})</span>
          </button>
        </div>
      </div>

      {tab === "kb" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ค้นหาคู่มือ SOP, Playbook, แนวทางการทำงาน..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-4 text-xs shadow-card outline-none focus:border-blue-600"
              />
            </div>
            <button
              onClick={() => setShowAdd((v) => !v)}
              className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white"
            >
              <Plus className="h-4 w-4" />
              <span>เพิ่มเอกสารความรู้</span>
            </button>
          </div>

          {showAdd && (
            <form
              onSubmit={handleAddDoc}
              className="space-y-3 rounded-2xl border border-blue-200 bg-blue-50/40 p-4"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="ชื่อเอกสาร / SOP..."
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:col-span-2"
                />
                <div className="flex gap-2">
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as KnowledgeDoc["category"])
                    }
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs"
                  >
                    <option value="SOP">SOP</option>
                    <option value="Onboarding">Onboarding</option>
                    <option value="Playbook">Playbook</option>
                    <option value="Policy">Policy</option>
                  </select>
                  <select
                    value={deptId}
                    onChange={(e) => setDeptId(e.target.value)}
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <input
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="สรุปสั้น ๆ..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              />
              <textarea
                required
                rows={3}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="เนื้อหาขั้นตอนการทำงาน..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#1E3A8A] px-4 py-2 text-xs font-bold text-white"
              >
                บันทึกขึ้น Knowledge Base
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-2.5 lg:col-span-4">
              {filteredDocs.map((doc) => {
                const dept = departments.find((d) => d.id === doc.departmentId);
                const active = activeDoc?.id === doc.id;
                return (
                  <button
                    key={doc.id}
                    onClick={() => setSelectedDocId(doc.id)}
                    className={`block w-full rounded-2xl border p-4 text-left transition ${
                      active
                        ? "border-[#1E3A8A] bg-[#1E3A8A] text-white shadow-md"
                        : "border-slate-200 bg-white hover:border-blue-300"
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold">
                      <span
                        className={`rounded px-2 py-0.5 ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-blue-50 text-blue-700"
                        }`}
                      >
                        {doc.category} · {dept?.shortName}
                      </span>
                      <span className={active ? "text-blue-100" : "text-slate-400"}>
                        อ่าน {doc.readTime}
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-bold">{doc.title}</p>
                    <p
                      className={`mt-1 line-clamp-2 text-xs ${
                        active ? "text-blue-100" : "text-slate-500"
                      }`}
                    >
                      {doc.summary}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-8">
              {activeDoc ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-md bg-blue-50 px-2.5 py-1 font-bold text-blue-700">
                      {activeDoc.category}
                    </span>
                    <span className="text-slate-400">
                      อัปเดตเมื่อ {activeDoc.updatedAt} · โดย{" "}
                      {members.find((m) => m.id === activeDoc.authorId)?.name}
                    </span>
                  </div>
                  <h2 className="mt-3 text-xl font-extrabold text-slate-900">
                    {activeDoc.title}
                  </h2>
                  <p className="mt-2 text-sm text-slate-600">{activeDoc.summary}</p>

                  <div className="mt-6 space-y-5 border-t border-slate-100 pt-5">
                    {activeDoc.sections.map((sec, idx) => (
                      <div key={idx}>
                        <h3 className="text-sm font-bold text-slate-900">
                          {sec.heading}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                          {sec.body}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-200 p-12 text-center text-xs text-slate-400">
                  ไม่พบเอกสาร
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === "archive" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {projectArchives.map((arch) => {
            const dept = departments.find((d) => d.id === arch.departmentId);
            const lead = members.find((m) => m.id === arch.leadId);
            return (
              <div
                key={arch.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-700">
                    Archived · {dept?.name}
                  </span>
                  <span className="text-xs text-slate-400">
                    {arch.startDate} – {arch.completedDate}
                  </span>
                </div>
                <h2 className="mt-3 text-lg font-extrabold text-slate-900">
                  {arch.projectName}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {arch.summary}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs">
                  <div>
                    <span className="text-slate-400">หัวหน้าโครงการ: </span>
                    <span className="font-bold text-slate-800">{lead?.name}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">ความสำเร็จ: </span>
                    <span className="font-bold text-emerald-700">
                      {arch.completedTasks}/{arch.totalTasks} งาน (100%)
                    </span>
                  </div>
                </div>

                <div className="mt-4 space-y-3 text-xs">
                  <div>
                    <p className="mb-1 flex items-center gap-1.5 font-bold text-slate-800">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      การตัดสินใจสำคัญ (Key Decisions)
                    </p>
                    <ul className="list-inside list-disc space-y-1 text-slate-600">
                      {arch.keyDecisions.map((kd, idx) => (
                        <li key={idx}>{kd}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="mb-1 flex items-center gap-1.5 font-bold text-slate-800">
                      <FileText className="h-3.5 w-3.5 text-blue-600" />
                      ไฟล์ส่งมอบ (Deliverables)
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {arch.deliverables.map((dl, idx) => (
                        <span
                          key={idx}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700"
                        >
                          {dl}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="mb-1 flex items-center gap-1.5 font-bold text-slate-800">
                      <MessageSquare className="h-3.5 w-3.5 text-violet-600" />
                      สรุปประเด็นสำคัญจากแชท
                    </p>
                    <ul className="space-y-1 text-slate-600">
                      {arch.chatHighlights.map((ch, idx) => (
                        <li key={idx}>• {ch}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function KnowledgePage() {
  return (
    <Suspense fallback={<div className="p-6 text-xs text-slate-500">Loading Knowledge Base...</div>}>
      <KnowledgeInner />
    </Suspense>
  );
}
