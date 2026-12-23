"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Download,
  FileText,
  Hash,
  ListTodo,
  Lock,
  Paperclip,
  Pin,
  Reply,
  Search,
  Send,
  Users,
  X,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import {
  downloadFromStorage,
  uploadBinaryToStorage,
} from "@/lib/supabaseService";
import { CreateTaskModal } from "@/components/CreateTaskModal";
import { TaskModal } from "@/components/TaskModal";
import { ChatMessage } from "@/types/workspace";

function ChatPageInner() {
  const searchParams = useSearchParams();
  const {
    channels,
    messages,
    members,
    tasks,
    currentUser,
    sendMessage,
    togglePinMessage,
    toggleSaveMessage,
    markChannelRead,
  } = useWorkspace();

  const [activeChannelId, setActiveChannelId] = useState(
    channels[0]?.id ?? ""
  );
  const [channelSearch, setChannelSearch] = useState("");
  const [msgSearch, setMsgSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [attachFile, setAttachFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [taskFromMsg, setTaskFromMsg] = useState<ChatMessage | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [mobileShowChat, setMobileShowChat] = useState(false);

  useEffect(() => {
    const chParam = searchParams.get("channel");
    if (chParam && channels.some((c) => c.id === chParam)) {
      setActiveChannelId(chParam);
    }
  }, [searchParams, channels]);

  useEffect(() => {
    markChannelRead(activeChannelId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChannelId]);

  const activeChannel =
    channels.find((c) => c.id === activeChannelId) ?? channels[0] ?? null;

  const channelMessages = useMemo(() => {
    if (!activeChannel) return [];
    const q = msgSearch.trim().toLowerCase();
    return messages.filter((m) => {
      if (m.channelId !== activeChannel.id) return false;
      if (!q) return true;
      return m.content.toLowerCase().includes(q);
    });
  }, [messages, activeChannel, msgSearch]);

  if (!activeChannel) {
    return (
      <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
        ยังไม่มีห้องแชทในกลุ่มของคุณ กรุณาสร้างหรือเข้าร่วมกลุ่มในหน้า กลุ่มงานและทีม
      </div>
    );
  }

  const pinnedMessages = messages.filter(
    (m) => m.channelId === activeChannel.id && m.isPinned
  );

  const sharedFiles = messages.filter(
    (m) => m.channelId === activeChannel.id && m.attachment
  );

  const linkedTasks = tasks.filter(
    (t) =>
      t.id === activeChannel.taskId ||
      channelMessages.some((m) => m.linkedTaskId === t.id)
  );

  const channelMembers = members.filter((m) =>
    activeChannel.memberIds.includes(m.id)
  );

  const filteredChannels = channels.filter((c) =>
    c.name.toLowerCase().includes(channelSearch.trim().toLowerCase())
  );

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChannel) return;
    if (!draft.trim() && !attachFile) return;

    setSending(true);
    let attachment: ChatMessage["attachment"];
    if (attachFile) {
      const uploaded = await uploadBinaryToStorage(
        attachFile,
        `chat/${activeChannel.departmentId || activeChannel.id}`
      );
      const lower = attachFile.name.toLowerCase();
      attachment = {
        name: attachFile.name,
        size:
          uploaded?.sizeLabel ??
          `${Math.max(1, Math.round(attachFile.size / 1024))} KB`,
        type:
          lower.endsWith(".xlsx") || lower.endsWith(".xls")
            ? "xls"
            : lower.endsWith(".docx") || lower.endsWith(".doc")
            ? "doc"
            : lower.endsWith(".pptx") || lower.endsWith(".ppt")
            ? "ppt"
            : lower.endsWith(".png") ||
              lower.endsWith(".jpg") ||
              lower.endsWith(".jpeg")
            ? "img"
            : "pdf",
        storagePath: uploaded?.storagePath,
      };
    }

    sendMessage(activeChannel.id, draft, attachment, replyTo?.id);
    setDraft("");
    setAttachFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setReplyTo(null);
    setSending(false);
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-11rem)] max-w-[1440px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card md:h-[calc(100vh-7.5rem)]">
      {/* Column 1: Channel Categories */}
      <div
        className={`${
          mobileShowChat ? "hidden md:flex" : "flex w-full"
        } shrink-0 flex-col border-r border-slate-200 bg-slate-50/70 md:w-72`}
      >
        <div className="border-b border-slate-200 p-3.5">
          <h1 className="text-sm font-extrabold text-slate-900">
            Communication Hub
          </h1>
          <p className="text-[11px] text-slate-500">
            ห้องถาวร + แชทผูกกับงาน (แทนกลุ่ม LINE)
          </p>
          <div className="relative mt-2.5">
            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
            <input
              value={channelSearch}
              onChange={(e) => setChannelSearch(e.target.value)}
              placeholder="ค้นหาห้องสนทนา..."
              className="w-full rounded-xl border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs outline-none focus:border-blue-600"
            />
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-3">
          {[
            { kind: "organization", title: "Organization Channels" },
            { kind: "department", title: "Department Channels" },
            { kind: "task", title: "Task Discussions (ผูกกับงาน)" },
            { kind: "dm", title: "Direct Messages" },
          ].map((group) => {
            const list = filteredChannels.filter((c) => c.kind === group.kind);
            if (list.length === 0) return null;
            return (
              <div key={group.kind}>
                <p className="mb-1.5 px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {group.title}
                </p>
                <div className="space-y-0.5">
                  {list.map((ch) => {
                    const active = ch.id === activeChannel.id;
                    return (
                      <button
                        key={ch.id}
                        onClick={() => {
                          setActiveChannelId(ch.id);
                          setMobileShowChat(true);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition ${
                          active
                            ? "bg-[#1E3A8A] text-white"
                            : "text-slate-700 hover:bg-white hover:shadow-xs"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          {ch.kind === "dm" ? (
                            <Lock className="h-3.5 w-3.5 shrink-0 opacity-70" />
                          ) : ch.kind === "task" ? (
                            <ListTodo className="h-3.5 w-3.5 shrink-0 opacity-70" />
                          ) : (
                            <Hash className="h-3.5 w-3.5 shrink-0 opacity-70" />
                          )}
                          <span className="truncate">{ch.name}</span>
                        </span>
                        {ch.unreadCount > 0 && (
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                              active
                                ? "bg-white/20 text-white"
                                : "bg-blue-600 text-white"
                            }`}
                          >
                            {ch.unreadCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Column 2: Chat Stream */}
      <div
        className={`${
          mobileShowChat ? "flex" : "hidden md:flex"
        } min-w-0 flex-1 flex-col bg-white`}
      >
        {/* Channel Header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-3 py-3 sm:gap-3 sm:px-5 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileShowChat(false)}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 md:hidden"
              aria-label="กลับรายการห้องแชท"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h2 className="flex items-center gap-1.5 truncate text-sm font-extrabold text-slate-900">
                <span>#{activeChannel.name}</span>
              </h2>
              <p className="truncate text-[11px] text-slate-500">
                {channelMembers.length} สมาชิก · {activeChannel.description}
              </p>
            </div>
          </div>
          <div className="relative">
            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
            <input
              value={msgSearch}
              onChange={(e) => setMsgSearch(e.target.value)}
              placeholder="ค้นหาข้อความในห้อง..."
              className="w-40 rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-blue-600 focus:bg-white sm:w-56"
            />
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {channelMessages.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              ไม่พบข้อความที่ค้นหา
            </div>
          ) : (
            channelMessages.map((msg) => {
              const sender = members.find((m) => m.id === msg.senderId);
              const isMe = msg.senderId === currentUser.id;
              const parent = msg.replyToId
                ? messages.find((x) => x.id === msg.replyToId)
                : null;
              const linkedTask = msg.linkedTaskId
                ? tasks.find((t) => t.id === msg.linkedTaskId)
                : null;

              return (
                <div
                  key={msg.id}
                  className={`group flex items-start gap-3 ${
                    isMe ? "flex-row-reverse" : ""
                  }`}
                >
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: sender?.avatarColor ?? "#1E3A8A" }}
                  >
                    {sender?.initials ?? "??"}
                  </span>

                  <div
                    className={`flex max-w-[75%] flex-col space-y-1 ${
                      isMe ? "items-end text-right" : "items-start text-left"
                    }`}
                  >
                    <div
                      className={`flex items-center gap-2 text-[11px] ${
                        isMe ? "justify-end" : ""
                      }`}
                    >
                      <span className="font-bold text-slate-900">
                        {sender?.name}
                      </span>
                      <span className="text-slate-400">{msg.timestamp}</span>
                      {msg.isPinned && (
                        <span className="flex items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                          <Pin className="h-2.5 w-2.5" /> Pinned
                        </span>
                      )}
                      {msg.isSaved && (
                        <span className="flex items-center gap-0.5 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                          <Bookmark className="h-2.5 w-2.5" /> Saved
                        </span>
                      )}
                    </div>

                    {parent && (
                      <div className="rounded-lg border-l-2 border-blue-400 bg-slate-50 px-2.5 py-1 text-left text-[11px] text-slate-500">
                        ตอบกลับ: {parent.content.slice(0, 60)}...
                      </div>
                    )}

                    <div
                      className={`rounded-2xl px-4 py-2.5 text-left text-xs leading-relaxed ${
                        isMe
                          ? "bg-[#2563EB] text-white"
                          : "border border-slate-200/80 bg-slate-50 text-slate-800"
                      }`}
                    >
                      <p>{msg.content}</p>
                      {msg.attachment && (
                        <div
                          className={`mt-2 flex items-center gap-2 rounded-xl px-3 py-2 text-xs ${
                            isMe
                              ? "bg-white/15 text-white"
                              : "border border-slate-200 bg-white text-slate-800"
                          }`}
                        >
                          <FileText className="h-4 w-4 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold">
                              {msg.attachment.name}
                            </p>
                            <p className="text-[10px] opacity-75">
                              {msg.attachment.size}
                            </p>
                          </div>
                          {msg.attachment.storagePath && (
                            <button
                              type="button"
                              onClick={() =>
                                void downloadFromStorage(
                                  msg.attachment!.storagePath!,
                                  msg.attachment!.name
                                )
                              }
                              className={`rounded-lg px-2 py-1 text-[11px] font-semibold ${
                                isMe
                                  ? "bg-white/25 text-white hover:bg-white/35"
                                  : "bg-blue-50 text-[#1E3A8A] hover:bg-blue-100"
                              }`}
                            >
                              <Download className="inline h-3 w-3" /> เปิด
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Linked Task Badge */}
                    {linkedTask && (
                      <button
                        onClick={() => setSelectedTaskId(linkedTask.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>
                          เชื่อมเป็นงานแล้ว: {linkedTask.code} · {linkedTask.title}
                        </span>
                      </button>
                    )}

                    {/* Quick Message Actions */}
                    <div
                      className={`flex items-center gap-1 pt-0.5 opacity-80 transition group-hover:opacity-100 ${
                        isMe ? "justify-end" : ""
                      }`}
                    >
                      {!linkedTask && (
                        <button
                          onClick={() => setTaskFromMsg(msg)}
                          className="flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 hover:bg-blue-100"
                        >
                          <ListTodo className="h-3 w-3" />
                          <span>Create Task from Message</span>
                        </button>
                      )}
                      <button
                        onClick={() => setReplyTo(msg)}
                        className="rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 hover:bg-slate-100"
                      >
                        <Reply className="inline h-3 w-3" /> ตอบกลับ
                      </button>
                      <button
                        onClick={() => togglePinMessage(msg.id)}
                        className="rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 hover:bg-slate-100"
                      >
                        <Pin className="inline h-3 w-3" /> ปักหมุด
                      </button>
                      <button
                        onClick={() => toggleSaveMessage(msg.id)}
                        className="rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 hover:bg-slate-100"
                      >
                        <Bookmark className="inline h-3 w-3" /> บันทึก
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Input */}
        <form
          onSubmit={handleSend}
          className="border-t border-slate-200 bg-slate-50/50 p-3.5"
        >
          {replyTo && (
            <div className="mb-2 flex items-center justify-between rounded-lg bg-blue-50 px-3 py-1.5 text-xs text-blue-700">
              <span className="truncate">
                กำลังตอบกลับ: {replyTo.content.slice(0, 50)}...
              </span>
              <button
                type="button"
                onClick={() => setReplyTo(null)}
                className="font-bold"
              >
                ×
              </button>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            onChange={(e) => setAttachFile(e.target.files?.[0] ?? null)}
            className="hidden"
          />
          {attachFile && (
            <div className="mb-2 flex items-center justify-between rounded-lg bg-blue-50 px-3 py-1.5 text-xs text-[#1E3A8A]">
              <span className="truncate font-semibold">
                ไฟล์ที่แนบ: {attachFile.name} (
                {Math.max(1, Math.round(attachFile.size / 1024))} KB)
              </span>
              <button
                type="button"
                onClick={() => {
                  setAttachFile(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                className="text-slate-400 hover:text-rose-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="เลือกไฟล์จากเครื่อง"
              className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-500 hover:bg-slate-100"
            >
              <Paperclip className="h-4 w-4" />
            </button>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`พิมพ์ข้อความใน #${activeChannel.name}...`}
              className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs outline-none focus:border-blue-600"
            />
            <button
              type="submit"
              disabled={sending}
              className="flex items-center gap-1.5 rounded-xl bg-[#1E3A8A] px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{sending ? "กำลังส่ง..." : "ส่ง"}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Column 3: Right Context Panel */}
      <div className="hidden w-72 shrink-0 flex-col space-y-5 overflow-y-auto border-l border-slate-200 bg-slate-50/50 p-4 xl:flex">
        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
            <Users className="h-3.5 w-3.5" />
            สมาชิกในห้อง ({channelMembers.length})
          </h3>
          <div className="mt-2.5 space-y-2">
            {channelMembers.map((m) => (
              <div key={m.id} className="flex items-center gap-2 text-xs">
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white"
                  style={{ backgroundColor: m.avatarColor }}
                >
                  {m.initials}
                </span>
                <span className="truncate font-semibold text-slate-800">
                  {m.name}
                </span>
                {m.isOnline && (
                  <span className="ml-auto h-2 w-2 rounded-full bg-emerald-500" />
                )}
              </div>
            ))}
          </div>
        </div>

        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
            <Pin className="h-3.5 w-3.5" />
            ข้อความที่ปักหมุด ({pinnedMessages.length})
          </h3>
          <div className="mt-2 space-y-2">
            {pinnedMessages.length === 0 ? (
              <p className="text-[11px] text-slate-400">ยังไม่มีข้อความปักหมุด</p>
            ) : (
              pinnedMessages.map((pm) => (
                <div
                  key={pm.id}
                  className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-2.5 text-[11px] text-slate-700"
                >
                  {pm.content}
                </div>
              ))
            )}
          </div>
        </div>

        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
            <FileText className="h-3.5 w-3.5" />
            ไฟล์ที่แชร์ในห้อง ({sharedFiles.length})
          </h3>
          <div className="mt-2 space-y-1.5">
            {sharedFiles.length === 0 ? (
              <p className="text-[11px] text-slate-400">ยังไม่มีไฟล์ในห้องนี้</p>
            ) : (
              sharedFiles.map((sm) => (
                <div
                  key={sm.id}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <p className="truncate font-semibold text-slate-800">
                    {sm.attachment?.name}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {sm.attachment?.size} · {sm.timestamp}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
            <ListTodo className="h-3.5 w-3.5" />
            งานที่เชื่อมโยง ({linkedTasks.length})
          </h3>
          <div className="mt-2 space-y-1.5">
            {linkedTasks.map((t) => (
              <button
                key={t.id}
                onClick={() => setSelectedTaskId(t.id)}
                className="block w-full rounded-xl border border-slate-200 bg-white p-2.5 text-left text-xs hover:border-blue-300"
              >
                <p className="font-bold text-slate-900">
                  {t.code} · {t.title}
                </p>
                <p className="text-[10px] text-slate-500">{t.status}</p>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Modals */}
      <CreateTaskModal
        open={Boolean(taskFromMsg)}
        onClose={() => setTaskFromMsg(null)}
        initialTitle={
          taskFromMsg ? taskFromMsg.content.slice(0, 60) : ""
        }
        initialDescription={taskFromMsg?.content ?? ""}
        initialDepartmentId={activeChannel.departmentId}
        sourceMessageId={taskFromMsg?.id}
        sourceChannelName={`#${activeChannel.name}`}
        onCreated={(id) => setSelectedTaskId(id)}
      />
      <TaskModal taskId={selectedTaskId} onClose={() => setSelectedTaskId(null)} />
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<div className="p-6 text-xs text-slate-500">Loading Chat Hub...</div>}>
      <ChatPageInner />
    </Suspense>
  );
}
