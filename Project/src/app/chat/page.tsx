"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Download,
  FileText,
  Hash,
  Info,
  ListTodo,
  Lock,
  MessageSquare,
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

  const [activeChannelId, setActiveChannelId] = useState(channels[0]?.id ?? "");
  const [channelSearch, setChannelSearch] = useState("");
  const [msgSearch, setMsgSearch] = useState("");
  const [showMsgSearch, setShowMsgSearch] = useState(false);
  const [showInfoDrawer, setShowInfoDrawer] = useState(false);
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
      setMobileShowChat(true);
    } else if (
      (!activeChannelId || !channels.some((c) => c.id === activeChannelId)) &&
      channels[0]
    ) {
      setActiveChannelId(channels[0].id);
    }
  }, [searchParams, channels, activeChannelId]);

  useEffect(() => {
    if (activeChannelId) markChannelRead(activeChannelId);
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
      <div className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-card sm:p-12">
        <MessageSquare className="mx-auto h-10 w-10 text-slate-300" />
        <p className="mt-3 text-base font-bold text-slate-800">
          ยังไม่มีห้องแชทในพื้นที่ทำงาน
        </p>
        <p className="mt-1 text-sm text-slate-500">
          สร้างกลุ่มงานหรือสร้างงานใหม่ เพื่อเปิดห้องสนทนาสำหรับพูดคุยและส่งไฟล์ร่วมกัน
        </p>
        <Link
          href="/departments"
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#1E3A8A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
        >
          ไปที่กลุ่มงานและทีม
        </Link>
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
              lower.endsWith(".jpeg") ||
              lower.endsWith(".webp")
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

  const infoPanelContent = (
    <div className="space-y-5">
      <div>
        <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
          <Users className="h-3.5 w-3.5" />
          <span>สมาชิกในห้อง ({channelMembers.length})</span>
        </h3>
        <div className="mt-2.5 space-y-2">
          {channelMembers.map((m) => (
            <div key={m.id} className="flex items-center gap-2.5 text-xs">
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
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
        <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
          <Pin className="h-3.5 w-3.5" />
          <span>ข้อความที่ปักหมุด ({pinnedMessages.length})</span>
        </h3>
        <div className="mt-2 space-y-2">
          {pinnedMessages.length === 0 ? (
            <p className="text-xs text-slate-400">ยังไม่มีข้อความปักหมุด</p>
          ) : (
            pinnedMessages.map((pm) => (
              <div
                key={pm.id}
                className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-2.5 text-xs text-slate-700"
              >
                {pm.content}
              </div>
            ))
          )}
        </div>
      </div>

      <div>
        <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
          <FileText className="h-3.5 w-3.5" />
          <span>ไฟล์ที่แชร์ในห้อง ({sharedFiles.length})</span>
        </h3>
        <div className="mt-2 space-y-2">
          {sharedFiles.length === 0 ? (
            <p className="text-xs text-slate-400">ยังไม่มีไฟล์ในห้องนี้</p>
          ) : (
            sharedFiles.map((sm) => (
              <div
                key={sm.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-800">
                    {sm.attachment?.name}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {sm.attachment?.size}
                  </p>
                </div>
                {sm.attachment?.storagePath && (
                  <button
                    type="button"
                    onClick={() =>
                      void downloadFromStorage(
                        sm.attachment!.storagePath!,
                        sm.attachment!.name
                      )
                    }
                    className="rounded-lg bg-blue-50 p-1.5 text-[#1E3A8A] hover:bg-blue-100"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {linkedTasks.length > 0 && (
        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
            <ListTodo className="h-3.5 w-3.5" />
            <span>งานที่เชื่อมโยง ({linkedTasks.length})</span>
          </h3>
          <div className="mt-2 space-y-1.5">
            {linkedTasks.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setSelectedTaskId(t.id);
                  setShowInfoDrawer(false);
                }}
                className="block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-xs hover:border-blue-300"
              >
                <span className="font-mono text-[11px] font-bold text-blue-600">
                  {t.code}
                </span>
                <p className="truncate font-semibold text-slate-800">
                  {t.title}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="mx-auto flex h-[calc(100dvh-10.2rem)] max-w-[1440px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card sm:rounded-3xl md:h-[calc(100dvh-7.5rem)]">
      {/* Column 1: Channel List */}
      <div
        className={`${
          mobileShowChat ? "hidden md:flex" : "flex w-full"
        } shrink-0 flex-col border-r border-slate-200 bg-slate-50/60 md:w-72`}
      >
        <div className="border-b border-slate-200 p-4">
          <h1 className="text-base font-bold text-slate-900">ห้องแชททีมและงาน</h1>
          <p className="text-xs text-slate-500">เลือกห้องเพื่อพูดคุยและส่งไฟล์</p>
          <div className="relative mt-3">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={channelSearch}
              onChange={(e) => setChannelSearch(e.target.value)}
              placeholder="ค้นหาห้องสนทนา..."
              className="w-full rounded-full border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-[#1E3A8A]"
            />
          </div>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-3">
          {[
            { kind: "department", title: "แชทประจำกลุ่ม" },
            { kind: "task", title: "แชทเฉพาะงาน" },
            { kind: "organization", title: "ห้องส่วนกลาง" },
            { kind: "dm", title: "แชทส่วนตัว" },
          ].map((group) => {
            const list = filteredChannels.filter((c) => c.kind === group.kind);
            if (list.length === 0) return null;
            return (
              <div key={group.kind}>
                <p className="mb-1.5 px-2.5 text-xs font-bold text-slate-400">
                  {group.title}
                </p>
                <div className="space-y-1">
                  {list.map((ch) => {
                    const active = ch.id === activeChannel.id;
                    const chMsgs = messages.filter((m) => m.channelId === ch.id);
                    const lastMsg = chMsgs[chMsgs.length - 1];
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => {
                          setActiveChannelId(ch.id);
                          setMobileShowChat(true);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-2xl px-3 py-2.5 text-left transition ${
                          active
                            ? "bg-[#1E3A8A] text-white shadow-xs"
                            : "text-slate-700 hover:bg-white"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 text-sm font-semibold">
                            {ch.kind === "dm" ? (
                              <Lock className="h-3.5 w-3.5 shrink-0 opacity-75" />
                            ) : ch.kind === "task" ? (
                              <ListTodo className="h-3.5 w-3.5 shrink-0 opacity-75" />
                            ) : (
                              <Hash className="h-3.5 w-3.5 shrink-0 opacity-75" />
                            )}
                            <span className="truncate">{ch.name}</span>
                          </div>
                          {lastMsg && (
                            <p
                              className={`mt-0.5 truncate text-xs ${
                                active ? "text-blue-100" : "text-slate-400"
                              }`}
                            >
                              {lastMsg.content || lastMsg.attachment?.name}
                            </p>
                          )}
                        </div>
                        {ch.unreadCount > 0 && (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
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
        } relative min-w-0 flex-1 flex-col bg-white`}
      >
        {/* Channel Header */}
        <div className="border-b border-slate-200 px-3 py-3 sm:px-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileShowChat(false)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 md:hidden"
                aria-label="กลับรายการห้องแชท"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <h2 className="truncate text-sm font-bold text-slate-900 sm:text-base">
                  #{activeChannel.name}
                </h2>
                <p className="truncate text-xs text-slate-500">
                  {channelMembers.length} สมาชิก · {activeChannel.description}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowMsgSearch((v) => !v)}
                aria-label="ค้นหาข้อความ"
                className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${
                  showMsgSearch
                    ? "border-blue-200 bg-blue-50 text-[#1E3A8A]"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Search className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setShowInfoDrawer((v) => !v)}
                aria-label="ข้อมูลห้องและสมาชิก"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 xl:hidden"
              >
                <Info className="h-4 w-4" />
              </button>
            </div>
          </div>

          {showMsgSearch && (
            <div className="mt-2.5 flex items-center gap-2 border-t border-slate-100 pt-2.5">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                autoFocus
                value={msgSearch}
                onChange={(e) => setMsgSearch(e.target.value)}
                placeholder="ค้นหาข้อความในห้องนี้..."
                className="flex-1 bg-transparent text-sm outline-none"
              />
              {msgSearch && (
                <button
                  type="button"
                  onClick={() => setMsgSearch("")}
                  className="text-xs font-semibold text-slate-500"
                >
                  ล้าง
                </button>
              )}
            </div>
          )}
        </div>

        {/* Mobile/Tablet Info Drawer */}
        {showInfoDrawer && (
          <div className="absolute inset-0 z-20 flex flex-col bg-white p-4 xl:hidden">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <p className="text-sm font-bold text-slate-900">ข้อมูลห้อง #{activeChannel.name}</p>
              <button
                type="button"
                onClick={() => setShowInfoDrawer(false)}
                className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{infoPanelContent}</div>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto p-3.5 sm:p-5">
          {channelMessages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <MessageSquare className="h-10 w-10 text-slate-300" />
              <p className="mt-2 text-sm font-bold text-slate-700">
                ยังไม่มีข้อความในห้องนี้
              </p>
              <p className="mt-0.5 text-xs text-slate-400">
                เริ่มต้นพิมพ์ข้อความหรือแนบไฟล์ให้ทีมได้เลย
              </p>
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
                  className={`group flex items-start gap-2.5 ${
                    isMe ? "flex-row-reverse" : "flex-row"
                  }`}
                >
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: sender?.avatarColor ?? "#1E3A8A" }}
                  >
                    {sender?.initials ?? "US"}
                  </span>

                  <div
                    className={`flex max-w-[82%] flex-col space-y-1 sm:max-w-[72%] ${
                      isMe ? "items-end text-right" : "items-start text-left"
                    }`}
                  >
                    <div
                      className={`flex flex-wrap items-center gap-1.5 text-[11px] ${
                        isMe ? "flex-row-reverse" : "flex-row"
                      }`}
                    >
                      <span className="font-bold text-slate-900">
                        {isMe ? "คุณ" : sender?.name ?? "สมาชิก"}
                      </span>
                      <span className="text-slate-400">{msg.timestamp}</span>
                      {msg.isPinned && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                          <Pin className="h-2.5 w-2.5" /> ปักหมุด
                        </span>
                      )}
                      {msg.isSaved && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                          <Bookmark className="h-2.5 w-2.5" /> บันทึก
                        </span>
                      )}
                    </div>

                    {parent && (
                      <div className="rounded-xl border-l-2 border-blue-400 bg-slate-50 px-3 py-1.5 text-left text-xs text-slate-500">
                        ตอบกลับ: {parent.content.slice(0, 50)}
                      </div>
                    )}

                    <div
                      className={`rounded-2xl px-4 py-2.5 text-left text-sm leading-relaxed shadow-xs ${
                        isMe
                          ? "rounded-tr-sm bg-[#1E3A8A] text-white"
                          : "rounded-tl-sm border border-slate-200/80 bg-slate-50 text-slate-800"
                      }`}
                    >
                      {msg.content && <p>{msg.content}</p>}
                      {msg.attachment && (
                        <div
                          className={`mt-2 flex flex-wrap items-center gap-2 rounded-xl px-3 py-2 text-xs ${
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
                            <p className="text-[11px] opacity-75">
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
                              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                isMe
                                  ? "bg-white text-[#1E3A8A] hover:bg-blue-50"
                                  : "bg-blue-50 text-[#1E3A8A] hover:bg-blue-100"
                              }`}
                            >
                              <Download className="inline h-3 w-3" /> เปิด
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {linkedTask && (
                      <button
                        type="button"
                        onClick={() => setSelectedTaskId(linkedTask.id)}
                        className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        <span>
                          {linkedTask.code} · {linkedTask.title}
                        </span>
                      </button>
                    )}

                    {/* Compact Action Bar */}
                    <div
                      className={`flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px] text-slate-400 sm:opacity-75 sm:group-hover:opacity-100 ${
                        isMe ? "justify-end" : "justify-start"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setReplyTo(msg)}
                        className="rounded-md px-1.5 py-0.5 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <Reply className="inline h-3 w-3" /> ตอบ
                      </button>
                      <button
                        type="button"
                        onClick={() => togglePinMessage(msg.id)}
                        className="rounded-md px-1.5 py-0.5 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <Pin className="inline h-3 w-3" /> ปักหมุด
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSaveMessage(msg.id)}
                        className="rounded-md px-1.5 py-0.5 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <Bookmark className="inline h-3 w-3" /> บันทึก
                      </button>
                      {!linkedTask && (
                        <button
                          type="button"
                          onClick={() => setTaskFromMsg(msg)}
                          className="rounded-md px-1.5 py-0.5 font-semibold text-blue-600 hover:bg-blue-50"
                        >
                          <ListTodo className="inline h-3 w-3" /> สร้างงาน
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Composer */}
        <form
          onSubmit={handleSend}
          className="border-t border-slate-200 bg-slate-50/70 p-3 sm:p-3.5"
        >
          {replyTo && (
            <div className="mb-2 flex items-center justify-between rounded-xl bg-blue-50 px-3 py-1.5 text-xs text-blue-700">
              <span className="truncate">
                ตอบกลับ: {replyTo.content.slice(0, 50)}
              </span>
              <button
                type="button"
                onClick={() => setReplyTo(null)}
                className="font-bold"
              >
                <X className="h-3.5 w-3.5" />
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
            <div className="mb-2 flex items-center justify-between rounded-xl bg-blue-50 px-3 py-1.5 text-xs text-[#1E3A8A]">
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
              className="flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              <Paperclip className="h-4 w-4" />
              <span className="hidden sm:inline">เพิ่มไฟล์</span>
            </button>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`พิมพ์ข้อความใน #${activeChannel.name}...`}
              className="min-w-0 flex-1 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-base outline-none focus:border-[#1E3A8A] sm:text-sm"
            />
            <button
              type="submit"
              disabled={sending}
              className="flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#1E3A8A] px-4 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-60 sm:px-5"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{sending ? "..." : "ส่ง"}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Column 3: Right Context Panel on Desktop */}
      <div className="hidden w-72 shrink-0 flex-col overflow-y-auto border-l border-slate-200 bg-slate-50/50 p-4 xl:flex">
        {infoPanelContent}
      </div>

      <CreateTaskModal
        open={Boolean(taskFromMsg)}
        onClose={() => setTaskFromMsg(null)}
        initialTitle={taskFromMsg ? taskFromMsg.content.slice(0, 60) : ""}
        initialDescription={
          taskFromMsg
            ? `สร้างจากข้อความใน #${activeChannel.name}: "${taskFromMsg.content}"`
            : ""
        }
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
    <Suspense
      fallback={
        <div className="p-6 text-sm text-slate-500">กำลังโหลดห้องสนทนา...</div>
      }
    >
      <ChatPageInner />
    </Suspense>
  );
}
