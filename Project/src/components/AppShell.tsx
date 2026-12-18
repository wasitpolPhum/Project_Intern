"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  Calendar,
  CheckCheck,
  CheckSquare,
  Database,
  FolderOpen,
  KanbanSquare,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  Plus,
  Search,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { CreateTaskModal } from "@/components/CreateTaskModal";
import { GlobalSearchModal } from "@/components/GlobalSearchModal";
import { TaskModal } from "@/components/TaskModal";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    currentUser,
    members,
    departments,
    channels,
    tasks,
    notifications,
    supabaseStatus,
    lastSyncedAt,
    signOutSupabase,
    markNotificationRead,
    markAllNotificationsRead,
  } = useWorkspace();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [notiOpen, setNotiOpen] = useState(false);

  const unreadChatCount = channels.reduce((sum, ch) => sum + ch.unreadCount, 0);
  const unreadNotiCount = notifications.filter((n) => !n.read).length;
  const pendingReviewCount = tasks.filter(
    (t) => t.status === "Pending Review" || t.status === "Revision Required"
  ).length;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const navGroups = [
    {
      label: "งานของฉัน",
      items: [
        { href: "/", label: "ภาพรวม (Dashboard)", icon: LayoutDashboard },
        { href: "/my-tasks", label: "งานของฉัน (My Tasks)", icon: CheckSquare },
      ],
    },
    {
      label: "การทำงานเป็นทีม",
      items: [
        { href: "/departments", label: "กลุ่มงานที่กำหนดเอง", icon: Building2 },
        {
          href: "/chat",
          label: "แชททีม (Chat)",
          icon: MessageSquare,
          badge: unreadChatCount > 0 ? unreadChatCount : undefined,
        },
        { href: "/announcements", label: "บอร์ดประกาศ", icon: Megaphone },
      ],
    },
    {
      label: "จัดการงานและเอกสาร",
      items: [
        {
          href: "/tasks",
          label: "บอร์ดงาน (Task Board)",
          icon: KanbanSquare,
          badge: pendingReviewCount > 0 ? pendingReviewCount : undefined,
        },
        { href: "/calendar", label: "ปฏิทินงาน", icon: Calendar },
        { href: "/files", label: "คลังไฟล์และเอกสาร", icon: FolderOpen },
      ],
    },
    {
      label: "ความรู้และวิเคราะห์ผล",
      items: [
        { href: "/knowledge", label: "คลังความรู้ & Archive", icon: BookOpen },
        { href: "/ai", label: "ผู้ช่วย AI", icon: Sparkles },
        { href: "/reports", label: "รายงานผล (Reports)", icon: BarChart3 },
      ],
    },
    {
      label: "ระบบ",
      items: [{ href: "/settings", label: "ตั้งค่า & Supabase", icon: Settings }],
    },
  ];

  const SidebarContent = (
    <div className="flex h-full flex-col bg-white">
      {/* Brand */}
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1E3A8A] text-sm font-bold text-white shadow-sm">
            W
          </div>
          <div>
            <p className="text-base font-bold tracking-tight text-slate-900">
              WORKSPACE
            </p>
            <p className="text-xs text-slate-400">ศูนย์กลางการทำงาน</p>
          </div>
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Org & Live Supabase Pill */}
      <div className="space-y-2.5 px-4 pt-4">
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50 px-3.5 py-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              พื้นที่ทำงานของฉัน
            </span>
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
          </div>
          <p className="mt-1 text-sm font-bold text-slate-900">
            All-in-One Workspace
          </p>
          <p className="text-xs text-slate-500">
            สมาชิก {members.length} คน · {departments.length} กลุ่มงาน
          </p>
        </div>

        <Link
          href="/settings"
          onClick={() => setMobileOpen(false)}
          className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100/70"
        >
          <span className="flex items-center gap-2">
            <Database className="h-3.5 w-3.5 text-emerald-600" />
            <span>
              {supabaseStatus === "connected"
                ? "เชื่อม Supabase แล้ว"
                : "สถานะ Supabase"}
            </span>
          </span>
          <span className="text-xs font-bold text-emerald-700">
            {lastSyncedAt ? lastSyncedAt : "Live"}
          </span>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {navGroups.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-xs font-semibold text-slate-400">
              {group.label}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                      active
                        ? "bg-[#1E3A8A] font-semibold text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          active ? "text-blue-200" : "text-slate-400"
                        }`}
                      />
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-blue-50 text-blue-700"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Real Logged-in User Footer */}
      <div className="border-t border-slate-100 p-3">
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-slate-50 px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: currentUser.avatarColor }}
            >
              {currentUser.initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900">
                {currentUser.name}
              </p>
              <p className="truncate text-xs text-slate-500">
                {currentUser.role}
              </p>
            </div>
          </div>
          <button
            onClick={() => void signOutSupabase()}
            title="ออกจากระบบ"
            className="rounded-xl p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="sticky top-0 h-screen w-64">{SidebarContent}</div>
      </aside>

      {/* Mobile Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 bg-white shadow-2xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3 backdrop-blur-md sm:gap-4 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="เปิดเมนู"
              className="shrink-0 rounded-xl border border-slate-200 p-2 text-slate-600 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              onClick={() => setSearchOpen(true)}
              className="flex min-w-0 flex-1 items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500 transition hover:border-blue-300 hover:bg-white sm:max-w-md sm:px-3.5"
            >
              <span className="flex min-w-0 items-center gap-2 truncate">
                <Search className="h-4 w-4 shrink-0 text-slate-400" />
                <span className="truncate">ค้นหางาน แชท ไฟล์...</span>
              </span>
              <kbd className="hidden shrink-0 rounded border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-400 sm:inline">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/ai"
              className="hidden items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 md:flex"
            >
              <Sparkles className="h-4 w-4" />
              <span>ผู้ช่วย AI</span>
            </Link>

            <button
              onClick={() => setCreateOpen(true)}
              className="flex items-center gap-1.5 rounded-xl bg-[#1E3A8A] px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 sm:px-4"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">สร้างงานใหม่</span>
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotiOpen((v) => !v)}
                className="relative rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 hover:bg-slate-50"
              >
                <Bell className="h-4 w-4" />
                {unreadNotiCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[11px] font-bold text-white">
                    {unreadNotiCount}
                  </span>
                )}
              </button>

              {notiOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl sm:w-96">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">
                      การแจ้งเตือน ({unreadNotiCount} ใหม่)
                    </span>
                    <button
                      onClick={markAllNotificationsRead}
                      className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      อ่านทั้งหมด
                    </button>
                  </div>
                  <div className="max-h-80 space-y-2 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-6 text-center text-sm text-slate-400">
                        ยังไม่มีการแจ้งเตือน
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          onClick={() => {
                            markNotificationRead(n.id);
                            setNotiOpen(false);
                            router.push(n.href);
                          }}
                          className={`block w-full rounded-xl border px-3.5 py-2.5 text-left transition ${
                            n.read
                              ? "border-slate-100 bg-white text-slate-500"
                              : "border-blue-100 bg-blue-50/60 text-slate-900"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold">{n.title}</span>
                            <span className="text-xs text-slate-400">
                              {n.timestamp}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-600">{n.body}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 pb-24 sm:p-6 md:pb-7">{children}</main>

        {/* Mobile Bottom Navigation Bar */}
        <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white/95 px-1 py-1.5 backdrop-blur-md md:hidden">
          {[
            { href: "/", label: "ภาพรวม", icon: LayoutDashboard },
            { href: "/my-tasks", label: "งานฉัน", icon: CheckSquare },
            { href: "/tasks", label: "บอร์ดงาน", icon: KanbanSquare },
            { href: "/departments", label: "กลุ่มงาน", icon: Building2 },
            { href: "/chat", label: "แชท", icon: MessageSquare },
          ].map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[11px] font-semibold transition ${
                  active ? "text-[#1E3A8A]" : "text-slate-500"
                }`}
              >
                <Icon
                  className={`h-5 w-5 ${
                    active ? "text-[#1E3A8A]" : "text-slate-400"
                  }`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Global Modals */}
      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectTask={(id) => setActiveTaskId(id)}
      />
      <CreateTaskModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(id) => setActiveTaskId(id)}
      />
      <TaskModal taskId={activeTaskId} onClose={() => setActiveTaskId(null)} />
    </div>
  );
}
