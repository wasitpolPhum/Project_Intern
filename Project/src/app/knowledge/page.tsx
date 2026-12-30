"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Archive,
  BookOpen,
  CheckCircle2,
  FileText,
  GitCommitHorizontal,
  Plus,
  Search,
  ShieldCheck,
  UserCheck,
  Wrench,
  HelpCircle,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { KnowledgeDoc } from "@/types/workspace";

const KB_CATEGORIES: Array<{
  id: "ALL" | KnowledgeDoc["category"];
  label: string;
  desc: string;
}> = [
  { id: "ALL", label: "ทั้งหมด", desc: "เอกสารและคู่มือทั้งหมด" },
  { id: "SOP", label: "SOP", desc: "คู่มือขั้นตอนการทำงาน" },
  { id: "FAQ", label: "FAQ", desc: "คำถามที่พบบ่อย" },
  { id: "Troubleshooting", label: "Troubleshooting", desc: "วิธีแก้ปัญหาที่เคยพบ" },
  { id: "Onboarding", label: "Onboarding", desc: "คู่มือสมาชิกใหม่" },
];

function KnowledgeInner() {
  const searchParams = useSearchParams();
  const {
    knowledgeDocs,
    projectArchives,
    decisionLogs,
    handovers,
    tasks,
    files,
    departments,
    members,
    currentUser,
    addKnowledgeDoc,
    deleteKnowledgeDoc,
    addProjectArchive,
    addDecisionLog,
    deleteDecisionLog,
    createHandover,
    toggleHandoverChecklist,
    approveHandover,
  } = useWorkspace();

  const [tab, setTab] = useState<"kb" | "archive" | "decisions" | "handover">("kb");
  const [kbCategory, setKbCategory] = useState<"ALL" | KnowledgeDoc["category"]>("ALL");
  const [search, setSearch] = useState("");
  const [selectedDocId, setSelectedDocId] = useState(knowledgeDocs[0]?.id ?? "");

  // Add KB modal
  const [showAddDoc, setShowAddDoc] = useState(false);
  const [docTitle, setDocTitle] = useState("");
  const [docCategory, setDocCategory] = useState<KnowledgeDoc["category"]>("SOP");
  const [docDeptId, setDocDeptId] = useState(departments[0]?.id ?? "");
  const [docOwnerId, setDocOwnerId] = useState(currentUser.id);
  const [docApproverId, setDocApproverId] = useState("");
  const [docReviewDate, setDocReviewDate] = useState("");
  const [docSummary, setDocSummary] = useState("");
  const [docBody, setDocBody] = useState("");

  // Add Archive modal
  const [showAddArch, setShowAddArch] = useState(false);
  const [archName, setArchName] = useState("");
  const [archDeptId, setArchDeptId] = useState(departments[0]?.id ?? "");
  const [archSummary, setArchSummary] = useState("");
  const [archDecisions, setArchDecisions] = useState("");
  const [archDeliverables, setArchDeliverables] = useState("");

  // Add Decision Log modal
  const [showAddDecision, setShowAddDecision] = useState(false);
  const [decDate, setDecDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [decTopic, setDecTopic] = useState("");
  const [decConclusion, setDecConclusion] = useState("");
  const [decReason, setDecReason] = useState("");
  const [decDeptId, setDecDeptId] = useState(departments[0]?.id ?? "");
  const [decApproverId, setDecApproverId] = useState(currentUser.id);

  // Add Handover modal
  const [showAddHandover, setShowAddHandover] = useState(false);
  const [hoDepartingId, setHoDepartingId] = useState(currentUser.id);
  const [hoSuccessorId, setHoSuccessorId] = useState("");
  const [hoDeptId, setHoDeptId] = useState(departments[0]?.id ?? "");
  const [hoNotes, setHoNotes] = useState("");
  const [hoContacts, setHoContacts] = useState("");
  const [hoIssues, setHoIssues] = useState("");

  useEffect(() => {
    const t = searchParams.get("tab");
    if (t === "archive" || t === "decisions" || t === "handover" || t === "kb") {
      setTab(t);
    }
  }, [searchParams]);

  useEffect(() => {
    if ((!docDeptId || !departments.some((d) => d.id === docDeptId)) && departments[0]) {
      setDocDeptId(departments[0].id);
      setArchDeptId(departments[0].id);
      setDecDeptId(departments[0].id);
      setHoDeptId(departments[0].id);
    }
  }, [departments, docDeptId]);

  const q = search.trim().toLowerCase();

  const filteredDocs = knowledgeDocs.filter((d) => {
    if (kbCategory !== "ALL" && d.category !== kbCategory) return false;
    if (!q) return true;
    return (
      d.title.toLowerCase().includes(q) ||
      d.summary.toLowerCase().includes(q) ||
      d.sections.some((s) => s.body.toLowerCase().includes(q))
    );
  });

  const activeDoc =
    filteredDocs.find((d) => d.id === selectedDocId) ?? filteredDocs[0] ?? null;

  const filteredDecisions = decisionLogs.filter((d) => {
    if (!q) return true;
    return (
      d.topic.toLowerCase().includes(q) ||
      d.decision.toLowerCase().includes(q) ||
      (d.reason ?? "").toLowerCase().includes(q)
    );
  });

  const handleAddDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim() || !docBody.trim()) return;
    addKnowledgeDoc(docTitle, docCategory, docDeptId, docSummary || docTitle, docBody, {
      ownerId: docOwnerId || currentUser.id,
      approverId: docApproverId || undefined,
      reviewDate: docReviewDate || undefined,
    });
    setDocTitle("");
    setDocSummary("");
    setDocBody("");
    setDocReviewDate("");
    setShowAddDoc(false);
  };

  const handleAddArchive = (e: React.FormEvent) => {
    e.preventDefault();
    if (!archName.trim() || !archSummary.trim()) return;
    const deptTasks = tasks.filter((t) => t.departmentId === archDeptId);
    addProjectArchive({
      projectName: archName.trim(),
      departmentId: archDeptId,
      startDate: new Date().toISOString().slice(0, 10),
      completedDate: new Date().toISOString().slice(0, 10),
      leadId: currentUser.id,
      memberIds: [currentUser.id],
      totalTasks: deptTasks.length,
      completedTasks: deptTasks.filter((t) => t.status === "Completed").length,
      summary: archSummary.trim(),
      keyDecisions: archDecisions
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      deliverables: archDeliverables
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      chatHighlights: [],
    });
    setArchName("");
    setArchSummary("");
    setArchDecisions("");
    setArchDeliverables("");
    setShowAddArch(false);
  };

  const handleAddDecision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!decTopic.trim() || !decConclusion.trim()) return;
    addDecisionLog({
      date: decDate,
      topic: decTopic.trim(),
      decision: decConclusion.trim(),
      reason: decReason.trim() || undefined,
      departmentId: decDeptId || undefined,
      approverId: decApproverId || currentUser.id,
    });
    setDecTopic("");
    setDecConclusion("");
    setDecReason("");
    setShowAddDecision(false);
  };

  const handleCreateHandover = (e: React.FormEvent) => {
    e.preventDefault();
    const departingTasks = tasks.filter(
      (t) =>
        t.status !== "Completed" &&
        (t.assigneeIds.includes(hoDepartingId) || t.createdById === hoDepartingId)
    );
    const departingFiles = files.filter((f) => f.uploadedById === hoDepartingId);
    createHandover({
      departingMemberId: hoDepartingId,
      successorMemberId: hoSuccessorId || undefined,
      departmentId: hoDeptId,
      notes: hoNotes,
      keyContacts: hoContacts,
      commonIssues: hoIssues,
      taskIds: departingTasks.map((t) => t.id),
      fileIds: departingFiles.map((f) => f.id),
    });
    setHoNotes("");
    setHoContacts("");
    setHoIssues("");
    setHoSuccessorId("");
    setShowAddHandover(false);
  };

  const getCategoryIcon = (cat: KnowledgeDoc["category"]) => {
    switch (cat) {
      case "FAQ":
        return <HelpCircle className="h-3.5 w-3.5" />;
      case "Troubleshooting":
        return <Wrench className="h-3.5 w-3.5" />;
      case "Onboarding":
        return <Users className="h-3.5 w-3.5" />;
      default:
        return <BookOpen className="h-3.5 w-3.5" />;
    }
  };

  return (
    <div className="mx-auto max-w-[1380px] space-y-5">
      {/* Header + 4 Hub Tabs */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            คลังความรู้ ประวัติการตัดสินใจ & ส่งต่องาน
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            รวบรวมคู่มือ SOP, FAQ, วิธีแก้ปัญหา, บันทึกข้อสรุปองค์กร และระบบส่งต่องาน (Employee Handover)
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "kb" as const, label: `คลังความรู้ (${knowledgeDocs.length})`, icon: BookOpen },
            { id: "archive" as const, label: `ประวัติโครงการ (${projectArchives.length})`, icon: Archive },
            { id: "decisions" as const, label: `การตัดสินใจ (${decisionLogs.length})`, icon: GitCommitHorizontal },
            { id: "handover" as const, label: `ส่งต่องาน (${handovers.length})`, icon: UserCheck },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? "bg-[#109B68] text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: Knowledge Base (5 categories + governance) */}
      {tab === "kb" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {KB_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setKbCategory(cat.id)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    kbCategory === cat.id
                      ? "bg-[#0B1C36] text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="flex flex-1 items-center gap-2 sm:max-w-md sm:flex-none">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="ค้นหา SOP, FAQ, วิธีแก้ปัญหา..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-[#109B68]"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowAddDoc(true)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#109B68] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0D875A]"
              >
                <Plus className="h-3.5 w-3.5" />
                เพิ่มคู่มือ
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-2.5 lg:col-span-4">
              {filteredDocs.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center">
                  <BookOpen className="mx-auto h-7 w-7 text-slate-300" />
                  <p className="mt-2 text-xs font-semibold text-slate-500">
                    ยังไม่มีเอกสารในหมวดนี้
                  </p>
                </div>
              ) : (
                filteredDocs.map((doc) => {
                  const dept = departments.find((d) => d.id === doc.departmentId);
                  const active = activeDoc?.id === doc.id;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => setSelectedDocId(doc.id)}
                      className={`w-full rounded-2xl border p-4 text-left transition ${
                        active
                          ? "border-[#109B68] bg-emerald-50/40 shadow-sm"
                          : "border-slate-200/80 bg-white hover:border-emerald-200"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                          {getCategoryIcon(doc.category)}
                          {doc.category}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {doc.updatedAt}
                        </span>
                      </div>
                      <p className="mt-2 text-sm font-bold text-slate-900">
                        {doc.title}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                        {doc.summary}
                      </p>
                      {dept && (
                        <p className="mt-2 text-[11px] font-medium text-slate-400">
                          ทีม: {dept.name}
                        </p>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 lg:col-span-8">
              {!activeDoc ? (
                <div className="flex h-64 flex-col items-center justify-center text-center text-slate-400">
                  <FileText className="h-9 w-9 text-slate-300" />
                  <p className="mt-2 text-sm font-semibold">
                    เลือกคู่มือด้านซ้ายเพื่ออ่าน หรือกดเพิ่มคู่มือใหม่
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-[#0D875A]">
                        {getCategoryIcon(activeDoc.category)}
                        {activeDoc.category}
                      </span>
                      <h2 className="mt-2 text-xl font-extrabold text-slate-900">
                        {activeDoc.title}
                      </h2>
                      <p className="mt-1 text-sm text-slate-500">
                        {activeDoc.summary}
                      </p>
                    </div>
                    {(currentUser.role === "Admin" ||
                      activeDoc.authorId === currentUser.id) && (
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            window.confirm(
                              `ต้องการลบคู่มือ "${activeDoc.title}" ใช่หรือไม่?`
                            )
                          ) {
                            deleteKnowledgeDoc(activeDoc.id);
                          }
                        }}
                        title="ลบคู่มือนี้"
                        className="rounded-xl border border-slate-200 p-2 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {/* Governance Metadata Strip */}
                  <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-100 bg-[#FAFBFD] p-3.5 text-xs sm:grid-cols-4">
                    <div>
                      <p className="text-[11px] font-semibold text-slate-400">เจ้าของข้อมูล</p>
                      <p className="mt-0.5 font-bold text-slate-800">
                        {members.find((m) => m.id === (activeDoc.ownerId || activeDoc.authorId))?.name ?? "ไม่ระบุ"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold text-slate-400">ผู้อนุมัติ</p>
                      <p className="mt-0.5 font-bold text-slate-800">
                        {activeDoc.approverId
                          ? members.find((m) => m.id === activeDoc.approverId)?.name ?? "รออนุมัติ"
                          : "รออนุมัติ"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold text-slate-400">ปรับปรุงล่าสุด</p>
                      <p className="mt-0.5 font-bold text-slate-800">
                        {activeDoc.updatedAt}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold text-slate-400">นัดทบทวน</p>
                      <p className="mt-0.5 font-bold text-slate-800">
                        {activeDoc.reviewDate || "ยังไม่กำหนด"}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {activeDoc.sections.map((sec, idx) => (
                      <div key={idx} className="rounded-xl border border-slate-100 p-4">
                        <h3 className="text-sm font-bold text-slate-900">
                          {sec.heading}
                        </h3>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                          {sec.body}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Project Archive */}
      {tab === "archive" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-600">
              บันทึกประวัติโครงการที่จบแล้ว เพื่อไม่ให้องค์ความรู้สูญหาย
            </p>
            <button
              type="button"
              onClick={() => setShowAddArch(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#109B68] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0D875A]"
            >
              <Plus className="h-3.5 w-3.5" />
              บันทึกประวัติโครงการ
            </button>
          </div>

          {projectArchives.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center">
              <Archive className="mx-auto h-9 w-9 text-slate-300" />
              <p className="mt-2 text-sm font-bold text-slate-700">
                ยังไม่มีประวัติโครงการที่บันทึกไว้
              </p>
              <p className="mt-1 text-xs text-slate-400">
                กดปุ่ม &ldquo;บันทึกประวัติโครงการ&rdquo; เพื่อสรุปผล บทเรียน และข้อผิดพลาดของโครงการที่ผ่านมา
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {projectArchives.map((p) => {
                const dept = departments.find((d) => d.id === p.departmentId);
                return (
                  <div
                    key={p.id}
                    className="rounded-2xl border border-slate-200/80 bg-white p-5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                        {dept?.name || "องค์กร"}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        ปิดโครงการ {p.completedDate}
                      </span>
                    </div>
                    <h3 className="mt-2 text-base font-extrabold text-slate-900">
                      {p.projectName}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">{p.summary}</p>
                    {p.keyDecisions.length > 0 && (
                      <div className="mt-3 rounded-xl bg-slate-50 p-3">
                        <p className="text-[11px] font-bold text-slate-500">
                          ข้อสรุปสำคัญ
                        </p>
                        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-slate-700">
                          {p.keyDecisions.map((d, i) => (
                            <li key={i}>{d}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {p.deliverables.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {p.deliverables.map((del, i) => (
                          <span
                            key={i}
                            className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-[#0D875A]"
                          >
                            {del}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Decision Log */}
      {tab === "decisions" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 sm:max-w-sm">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ค้นหาประเด็นหรือข้อสรุป..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-[#109B68]"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowAddDecision(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#109B68] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0D875A]"
            >
              <Plus className="h-3.5 w-3.5" />
              บันทึกการตัดสินใจ
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-bold text-slate-500">
                <tr>
                  <th className="px-4 py-3">วันที่</th>
                  <th className="px-4 py-3">ประเด็น</th>
                  <th className="px-4 py-3">ข้อสรุป</th>
                  <th className="px-4 py-3">ผู้อนุมัติ</th>
                  <th className="px-4 py-3">ทีม</th>
                  <th className="px-4 py-3 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDecisions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-xs text-slate-400">
                      ยังไม่มีบันทึกการตัดสินใจ — เก็บข้อสรุปสำคัญว่าตกลงอะไร เพราะอะไร และใครอนุมัติไว้ที่นี่
                    </td>
                  </tr>
                ) : (
                  filteredDecisions.map((d) => {
                    const approver = members.find((m) => m.id === d.approverId);
                    const dept = departments.find((dep) => dep.id === d.departmentId);
                    const canDel =
                      currentUser.role === "Admin" ||
                      d.createdById === currentUser.id ||
                      d.approverId === currentUser.id;
                    return (
                      <tr key={d.id} className="hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-500">
                          {d.date}
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-900">
                          {d.topic}
                          {d.reason && (
                            <p className="mt-0.5 text-xs font-normal text-slate-500">
                              เหตุผล: {d.reason}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 font-semibold text-[#0D875A]">
                          {d.decision}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-700">
                          {approver?.name ?? "ไม่ระบุ"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                          {dept?.name ?? "องค์กร"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          {canDel && (
                            <button
                              type="button"
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `ต้องการลบบันทึก "${d.topic}" ใช่หรือไม่?`
                                  )
                                ) {
                                  deleteDecisionLog(d.id);
                                }
                              }}
                              title="ลบรายการนี้"
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Employee Handover */}
      {tab === "handover" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#109B68]" />
              <div className="text-xs text-slate-700">
                <p className="font-bold text-slate-900">
                  ระบบส่งต่องาน (Employee Handover) — ปลอดภัยตามสิทธิ์
                </p>
                <p className="mt-0.5">
                  ระบบจะรวบรวมเฉพาะงานและไฟล์ที่เป็นขององค์กรให้ผู้รับช่วงงานเท่านั้น ข้อความส่วนตัวจะไม่ถูกเปิดเผยอัตโนมัติ
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowAddHandover(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1C36] px-4 py-2 text-xs font-bold text-white hover:bg-[#109B68]"
            >
              <Plus className="h-3.5 w-3.5" />
              เริ่มการส่งต่องาน
            </button>
          </div>

          {handovers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center">
              <UserCheck className="mx-auto h-9 w-9 text-slate-300" />
              <p className="mt-2 text-sm font-bold text-slate-700">
                ยังไม่มีรายการส่งต่องาน
              </p>
              <p className="mt-1 text-xs text-slate-400">
                เมื่อสมาชิกเปลี่ยนตำแหน่งหรือลาออก กด &ldquo;เริ่มการส่งต่องาน&rdquo; เพื่อสร้าง Checklist ครบ 5 ขั้นตอน
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {handovers.map((h) => {
                const departing = members.find((m) => m.id === h.departingMemberId);
                const successor = members.find((m) => m.id === h.successorMemberId);
                const doneCount = h.checklist.filter((c) => c.done).length;
                const pct =
                  h.checklist.length > 0
                    ? Math.round((doneCount / h.checklist.length) * 100)
                    : 0;
                return (
                  <div
                    key={h.id}
                    className="rounded-2xl border border-slate-200/80 bg-white p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              h.status === "Approved"
                                ? "bg-emerald-100 text-[#0D875A]"
                                : "bg-amber-100 text-amber-700"
                            }`}
                          >
                            {h.status === "Approved" ? "อนุมัติแล้ว" : "รอตรวจสอบ/อนุมัติ"}
                          </span>
                          <span className="text-xs text-slate-400">
                            งาน {h.taskIds.length} รายการ · ไฟล์ {h.fileIds.length} รายการ
                          </span>
                        </div>
                        <h3 className="mt-1.5 text-base font-extrabold text-slate-900">
                          ส่งต่อจาก {departing?.name ?? "สมาชิก"} →{" "}
                          {successor?.name ?? "ยังไม่ระบุผู้รับช่วง"}
                        </h3>
                      </div>

                      {h.status !== "Approved" && (
                        <button
                          type="button"
                          onClick={() => approveHandover(h.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#109B68] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0D875A]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          อนุมัติการส่งต่อ
                        </button>
                      )}
                    </div>

                    <div className="mt-4">
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-600">
                          Employee Handover Checklist ({doneCount}/{h.checklist.length})
                        </span>
                        <span className="font-extrabold text-[#109B68]">{pct}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-[#109B68] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {h.checklist.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => toggleHandoverChecklist(h.id, item.id)}
                            className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                              item.done
                                ? "border-emerald-200 bg-emerald-50 text-[#0D875A]"
                                : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-white"
                            }`}
                          >
                            <CheckCircle2
                              className={`h-4 w-4 shrink-0 ${
                                item.done ? "text-[#109B68]" : "text-slate-300"
                              }`}
                            />
                            <span className={item.done ? "line-through opacity-80" : ""}>
                              {item.label}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {(h.notes || h.keyContacts || h.commonIssues) && (
                      <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 text-xs sm:grid-cols-3">
                        {h.notes && (
                          <div>
                            <p className="font-bold text-slate-400">หมายเหตุ</p>
                            <p className="mt-0.5 text-slate-700">{h.notes}</p>
                          </div>
                        )}
                        {h.keyContacts && (
                          <div>
                            <p className="font-bold text-slate-400">ผู้ติดต่อสำคัญ</p>
                            <p className="mt-0.5 text-slate-700">{h.keyContacts}</p>
                          </div>
                        )}
                        {h.commonIssues && (
                          <div>
                            <p className="font-bold text-slate-400">ปัญหาที่พบบ่อย / ข้อควรระวัง</p>
                            <p className="mt-0.5 text-slate-700">{h.commonIssues}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Modal: Add KB Doc */}
      {showAddDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleAddDoc}
            className="w-full max-w-lg space-y-3.5 rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">เพิ่มคู่มือ / ความรู้ใหม่</h3>
              <button type="button" onClick={() => setShowAddDoc(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <input
              required
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              placeholder="หัวข้อเอกสาร เช่น ขั้นตอนขออนุมัติงบประมาณ"
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#109B68]"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={docCategory}
                onChange={(e) => setDocCategory(e.target.value as KnowledgeDoc["category"])}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                <option value="SOP">SOP — ขั้นตอนการทำงาน</option>
                <option value="FAQ">FAQ — คำถามที่พบบ่อย</option>
                <option value="Troubleshooting">Troubleshooting — วิธีแก้ปัญหา</option>
                <option value="Onboarding">Onboarding — คู่มือสมาชิกใหม่</option>
              </select>
              <select
                value={docDeptId}
                onChange={(e) => setDocDeptId(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={docOwnerId}
                onChange={(e) => setDocOwnerId(e.target.value)}
                className="rounded-xl border border-slate-200 px-2 py-2 text-xs"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    เจ้าของ: {m.name}
                  </option>
                ))}
              </select>
              <select
                value={docApproverId}
                onChange={(e) => setDocApproverId(e.target.value)}
                className="rounded-xl border border-slate-200 px-2 py-2 text-xs"
              >
                <option value="">ผู้อนุมัติ: รออนุมัติ</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={docReviewDate}
                onChange={(e) => setDocReviewDate(e.target.value)}
                className="rounded-xl border border-slate-200 px-2 py-2 text-xs"
              />
            </div>
            <input
              value={docSummary}
              onChange={(e) => setDocSummary(e.target.value)}
              placeholder="สรุปสั้นๆ 1 บรรทัด"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#109B68]"
            />
            <textarea
              required
              rows={4}
              value={docBody}
              onChange={(e) => setDocBody(e.target.value)}
              placeholder="รายละเอียดขั้นตอน คำตอบ หรือวิธีแก้ไข..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#109B68]"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddDoc(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600">
                ยกเลิก
              </button>
              <button type="submit" className="rounded-xl bg-[#109B68] px-4 py-2 text-xs font-bold text-white hover:bg-[#0D875A]">
                บันทึกคู่มือ
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Add Project Archive */}
      {showAddArch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleAddArchive}
            className="w-full max-w-lg space-y-3.5 rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">บันทึกประวัติโครงการ</h3>
              <button type="button" onClick={() => setShowAddArch(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <input
              required
              value={archName}
              onChange={(e) => setArchName(e.target.value)}
              placeholder="ชื่อโครงการ"
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
            />
            <select
              value={archDeptId}
              onChange={(e) => setArchDeptId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
            >
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <textarea
              required
              rows={3}
              value={archSummary}
              onChange={(e) => setArchSummary(e.target.value)}
              placeholder="สรุปผลการทำงาน บทเรียน และข้อผิดพลาดที่พบ..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <textarea
              rows={2}
              value={archDecisions}
              onChange={(e) => setArchDecisions(e.target.value)}
              placeholder="ข้อสรุปสำคัญ (บรรทัดละ 1 ข้อ)"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <textarea
              rows={2}
              value={archDeliverables}
              onChange={(e) => setArchDeliverables(e.target.value)}
              placeholder="ผลงานที่ส่งมอบ (บรรทัดละ 1 รายการ)"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddArch(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600">
                ยกเลิก
              </button>
              <button type="submit" className="rounded-xl bg-[#109B68] px-4 py-2 text-xs font-bold text-white hover:bg-[#0D875A]">
                บันทึกประวัติ
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Add Decision Log */}
      {showAddDecision && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleAddDecision}
            className="w-full max-w-lg space-y-3.5 rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">บันทึกการตัดสินใจ</h3>
              <button type="button" onClick={() => setShowAddDecision(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="date"
                required
                value={decDate}
                onChange={(e) => setDecDate(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <select
                value={decDeptId}
                onChange={(e) => setDecDeptId(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <input
              required
              value={decTopic}
              onChange={(e) => setDecTopic(e.target.value)}
              placeholder="ประเด็น เช่น เปลี่ยนรูปแบบงาน / ปรับงบประมาณ"
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
            />
            <input
              required
              value={decConclusion}
              onChange={(e) => setDecConclusion(e.target.value)}
              placeholder="ข้อสรุป เช่น ใช้รูปแบบใหม่ / ขยายกำหนดส่ง"
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
            />
            <textarea
              rows={2}
              value={decReason}
              onChange={(e) => setDecReason(e.target.value)}
              placeholder="เหตุผลประกอบการตัดสินใจ (ถ้ามี)"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <select
              value={decApproverId}
              onChange={(e) => setDecApproverId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  ผู้อนุมัติ: {m.name} ({m.role})
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddDecision(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600">
                ยกเลิก
              </button>
              <button type="submit" className="rounded-xl bg-[#109B68] px-4 py-2 text-xs font-bold text-white hover:bg-[#0D875A]">
                บันทึกข้อสรุป
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Create Handover */}
      {showAddHandover && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleCreateHandover}
            className="w-full max-w-lg space-y-3.5 rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">เริ่มการส่งต่องาน (Handover)</h3>
              <button type="button" onClick={() => setShowAddHandover(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={hoDepartingId}
                onChange={(e) => setHoDepartingId(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    ผู้ส่งต่อ: {m.name}
                  </option>
                ))}
              </select>
              <select
                value={hoSuccessorId}
                onChange={(e) => setHoSuccessorId(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                <option value="">เลือกผู้รับช่วงงาน...</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    ผู้รับช่วง: {m.name}
                  </option>
                ))}
              </select>
            </div>
            <select
              value={hoDeptId}
              onChange={(e) => setHoDeptId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
            >
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  ทีม: {d.name}
                </option>
              ))}
            </select>
            <textarea
              rows={2}
              value={hoNotes}
              onChange={(e) => setHoNotes(e.target.value)}
              placeholder="สรุปภาพรวมงานที่ค้างและลำดับความสำคัญ..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <input
              value={hoContacts}
              onChange={(e) => setHoContacts(e.target.value)}
              placeholder="ผู้ติดต่อสำคัญ (เช่น ลูกค้า/อาจารย์/หัวหน้าฝ่ายอื่น)"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <input
              value={hoIssues}
              onChange={(e) => setHoIssues(e.target.value)}
              placeholder="ปัญหาที่พบบ่อยและข้อควรระวัง"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddHandover(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600">
                ยกเลิก
              </button>
              <button type="submit" className="rounded-xl bg-[#0B1C36] px-4 py-2 text-xs font-bold text-white hover:bg-[#109B68]">
                สร้างรายการส่งต่องาน
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function KnowledgePage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">กำลังโหลดคลังความรู้...</div>}>
      <KnowledgeInner />
    </Suspense>
  );
}
