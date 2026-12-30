"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Heart,
  Megaphone,
  MessageSquare,
  Pin,
  Send,
  Trash2,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { Announcement } from "@/types/workspace";

const CATEGORIES: Array<"All" | Announcement["category"]> = [
  "All",
  "General",
  "SOP Updates",
  "Policy Updates",
  "New Hire",
  "Training",
];

export default function AnnouncementsPage() {
  const {
    announcements,
    departments,
    members,
    currentUser,
    createAnnouncement,
    toggleAcknowledgeAnnouncement,
    togglePinAnnouncement,
    reactAnnouncement,
    addAnnouncementComment,
    deleteAnnouncement,
  } = useWorkspace();

  const [category, setCategory] = useState<"All" | Announcement["category"]>("All");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [newCat, setNewCat] = useState<Announcement["category"]>("General");
  const [targetDeptId, setTargetDeptId] = useState(departments[0]?.id ?? "");
  const [pinOnCreate, setPinOnCreate] = useState(false);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});

  const filtered = announcements.filter(
    (a) => category === "All" || a.category === category
  );
  const pinnedList = announcements.filter((a) => a.isPinned);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    createAnnouncement(
      title,
      content,
      newCat,
      pinOnCreate,
      targetDeptId || departments[0]?.id
    );
    setTitle("");
    setContent("");
    setPinOnCreate(false);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
          Workspace / Team Announcements
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
          บอร์ดประกาศข่าวสารองค์กร (Announcement Board)
        </h1>
        <p className="text-sm text-slate-500">
          ประกาศสำคัญ ปักหมุด และติดตามได้ว่าสมาชิกคนใดกดรับทราบแล้ว (Read & Acknowledge)
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Category Filter */}
        <div className="lg:col-span-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
            <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
              หมวดหมู่ประกาศ
            </h2>
            <div className="space-y-1">
              {CATEGORIES.map((cat) => {
                const count =
                  cat === "All"
                    ? announcements.length
                    : announcements.filter((a) => a.category === cat).length;
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    onClick={() => setCategory(cat)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition ${
                      active
                        ? "bg-[#109B68] text-white"
                        : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <span>{cat === "All" ? "All Announcements" : cat}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Center Feed */}
        <div className="space-y-5 lg:col-span-6">
          {/* Create Announcement Composer */}
          <form
            onSubmit={handleCreate}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card"
          >
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
              <Megaphone className="h-4 w-4 text-blue-600" />
              <span>สร้างประกาศใหม่ถึงทีม</span>
            </div>
            <div className="space-y-3">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="หัวข้อประกาศ..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold outline-none focus:border-blue-600"
              />
              <textarea
                rows={3}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="รายละเอียดประกาศ กำหนดการ หรือการอัปเดตมาตรฐานการทำงาน..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-blue-600"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <select
                    value={newCat}
                    onChange={(e) =>
                      setNewCat(e.target.value as Announcement["category"])
                    }
                    className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    {CATEGORIES.filter((c) => c !== "All").map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  {departments.length > 0 && (
                    <select
                      value={targetDeptId || departments[0]?.id || ""}
                      onChange={(e) => setTargetDeptId(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                    >
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          กลุ่ม: {d.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600">
                    <input
                      type="checkbox"
                      checked={pinOnCreate}
                      onChange={(e) => setPinOnCreate(e.target.checked)}
                    />
                    <span>ปักหมุดประกาศ</span>
                  </label>
                </div>

                <button
                  type="submit"
                  className="rounded-xl bg-[#109B68] px-4 py-2 text-xs font-bold text-white hover:bg-[#0D875A]"
                >
                  โพสต์ประกาศ
                </button>
              </div>
            </div>
          </form>

          {/* Feed Cards */}
          {filtered.map((ann) => {
            const author = members.find((m) => m.id === ann.authorId);
            const ack = ann.acknowledgedByIds.includes(currentUser.id);
            const ackNames = members
              .filter((m) => ann.acknowledgedByIds.includes(m.id))
              .map((m) => m.name)
              .join(", ");

            return (
              <div
                key={ann.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white"
                      style={{ backgroundColor: author?.avatarColor ?? "#1E3A8A" }}
                    >
                      {author?.initials ?? "AD"}
                    </span>
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        {author?.name}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {author?.title} · {ann.createdAt}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700">
                      {ann.category}
                    </span>
                    <button
                      onClick={() => togglePinAnnouncement(ann.id)}
                      title="ปักหมุด / เลิกปักหมุด"
                      className={`rounded-lg p-1.5 ${
                        ann.isPinned
                          ? "bg-amber-50 text-amber-600"
                          : "text-slate-300 hover:bg-slate-100"
                      }`}
                    >
                      <Pin className="h-4 w-4" />
                    </button>
                    {(currentUser.role === "Admin" ||
                      ann.authorId === currentUser.id) && (
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            window.confirm(
                              `ต้องการลบประกาศ "${ann.title}" ใช่หรือไม่?`
                            )
                          ) {
                            deleteAnnouncement(ann.id);
                          }
                        }}
                        title="ลบประกาศนี้"
                        className="rounded-lg p-1.5 text-slate-300 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <h3 className="mt-3 text-base font-extrabold text-slate-900">
                  {ann.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                  {ann.content}
                </p>

                {/* Read & Acknowledge Bar */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5">
                  <div>
                    <p className="text-xs font-bold text-slate-800">
                      รับทราบแล้ว {ann.acknowledgedByIds.length}/{members.length} คน
                    </p>
                    <p className="text-[11px] text-slate-500">
                      ผู้รับทราบ: {ackNames}
                    </p>
                  </div>
                  <button
                    onClick={() => toggleAcknowledgeAnnouncement(ann.id)}
                    className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                      ack
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-[#109B68] text-white hover:bg-[#0D875A]"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{ack ? "รับทราบแล้ว" : "กดรับทราบประกาศ"}</span>
                  </button>
                </div>

                {/* Footer Actions */}
                <div className="mt-3 flex items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <button
                    onClick={() => reactAnnouncement(ann.id)}
                    className="flex items-center gap-1 hover:text-rose-600"
                  >
                    <Heart className="h-3.5 w-3.5" />
                    <span>{ann.reactions} ถูกใจ</span>
                  </button>
                  <span className="flex items-center gap-1">
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>{ann.comments.length} ความคิดเห็น</span>
                  </span>
                </div>

                {/* Comments */}
                {ann.comments.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {ann.comments.map((c) => {
                      const cmAuthor = members.find((m) => m.id === c.authorId);
                      return (
                        <div
                          key={c.id}
                          className="rounded-xl bg-slate-50 px-3 py-2 text-xs"
                        >
                          <span className="font-bold text-slate-900">
                            {cmAuthor?.name}:{" "}
                          </span>
                          <span className="text-slate-700">{c.content}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="mt-3 flex gap-2">
                  <input
                    value={commentInputs[ann.id] ?? ""}
                    onChange={(e) =>
                      setCommentInputs((prev) => ({
                        ...prev,
                        [ann.id]: e.target.value,
                      }))
                    }
                    placeholder="แสดงความคิดเห็น..."
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-blue-600"
                  />
                  <button
                    onClick={() => {
                      const text = commentInputs[ann.id] ?? "";
                      if (!text.trim()) return;
                      addAnnouncementComment(ann.id, text);
                      setCommentInputs((prev) => ({ ...prev, [ann.id]: "" }));
                    }}
                    className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Sidebar: Pinned */}
        <div className="lg:col-span-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
            <h2 className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Pin className="h-3.5 w-3.5 text-amber-500" />
              Pinned Announcements ({pinnedList.length})
            </h2>
            <div className="space-y-3">
              {pinnedList.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-amber-200/70 bg-amber-50/40 p-3"
                >
                  <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                    {p.category}
                  </span>
                  <p className="mt-1.5 text-xs font-bold text-slate-900">
                    {p.title}
                  </p>
                  <p className="mt-1 line-clamp-2 text-[11px] text-slate-600">
                    {p.content}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
