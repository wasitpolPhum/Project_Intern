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
  ChevronDown,
  Database,
  FolderOpen,
  KanbanSquare,
  LayoutDashboard,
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
    channels,
    tasks,
    notifications,
    supabaseStatus,
    lastSyncedAt,
    setCurrentUser,
    markNotificationRead,
    markAllNotificationsRead,
  } = useWorkspace();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [notiOpen, setNotiOpen] = useState(false);
  const [userSwitchOpen, setUserSwitchOpen] = useState(false);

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
      label: "YOUR WORK",
      items: [
        { href: "/", label: "Dashboard", icon: LayoutDashboard },
        { href: "/my-tasks", label: "My Tasks & Day", icon: CheckSquare },
      ],
    },
    {
      label: "TEAM",
      items: [
        { href: "/departments", label: "Departments", icon: Building2 },
        {
          href: "/chat",
          label: "Chat & Channels",
          icon: MessageSquare,
          badge: unreadChatCount > 0 ? unreadChatCount : undefined,
        },
        { href: "/announcements", label: "Announcements", icon: Megaphone },
      ],
    },
    {
      label: "MANAGEMENT",
      items: [
        {
          href: "/tasks",
          label: "Task Board",
          icon: KanbanSquare,
          badge: pendingReviewCount > 0 ? pendingReviewCount : undefined,
        },
        { href: "/calendar", label: "Calendar", icon: Calendar },
        { href: "/files", label: "Files & Docs", icon: FolderOpen },
      ],
    },
    {
      label: "INTELLIGENCE",
      items: [
        { href: "/knowledge", label: "Knowledge & Archive", icon: BookOpen },
        { href: "/ai", label: "AI Assistant", icon: Sparkles },
        { href: "/reports", label: "Reports & Analytics", icon: BarChart3 },
      ],
    },
    {
      label: "SETTINGS",
      items: [{ href: "/settings", label: "Settings & Roles", icon: Settings }],
    },
  ];

  const SidebarContent = (
    <div className="flex h-full flex-col bg-white">
      {/* Brand */}
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1E3A8A] text-sm font-extrabold text-white shadow-sm">
            W
          </div>
          <div>
            <p className="text-sm font-extrabold tracking-tight text-slate-900">
              WORKSPACE
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              All-in-One Platform
            </p>
          </div>
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Org & Live Supabase Pill */}
      <div className="space-y-2 px-4 pt-4">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Current Workspace
            </span>
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
          </div>
          <p className="mt-0.5 text-xs font-bold text-slate-900">
            My Organization · Small Team
          </p>
          <p className="text-[11px] text-slate-500">
            {members.length} Members · 5 Departments
          </p>
        </div>

        <Link
          href="/settings"
          onClick={() => setMobileOpen(false)}
          className="flex items-center justify-between rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3 py-2 text-[11px] font-semibold text-emerald-800 transition hover:bg-emerald-100/70"
        >
          <span className="flex items-center gap-1.5">
            <Database className="h-3.5 w-3.5 text-emerald-600" />
            <span>
              {supabaseStatus === "connected"
                ? "Supabase Connected"
                : "Supabase Mode"}
            </span>
          </span>
          <span className="text-[10px] font-bold text-emerald-700">
            {lastSyncedAt ? `Sync ${lastSyncedAt}` : "Live"}
          </span>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {navGroups.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {group.label}
            </p>
            <div className="space-y-0.5">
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
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-[13px] font-semibold transition ${
                      active
                        ? "bg-[#1E3A8A] text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon
                        className={`h-4 w-4 ${
                          active ? "text-blue-200" : "text-slate-400"
                        }`}
                      />
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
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

      {/* Current User Switcher */}
      <div className="relative border-t border-slate-100 p-3">
        <button
          onClick={() => setUserSwitchOpen((v) => !v)}
          className="flex w-full items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-left transition hover:bg-slate-100"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: currentUser.avatarColor }}
            >
              {currentUser.initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-900">
                {currentUser.name}
              </p>
              <p className="truncate text-[10px] font-medium text-slate-500">
                {currentUser.role} · สลับบัญชีทดสอบ
              </p>
            </div>
          </div>
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
        </button>

        {userSwitchOpen && (
          <div className="absolute bottom-16 left-3 right-3 z-40 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
            <p className="px-2 py-1 text-[10px] font-bold uppercase text-slate-400">
              สลับผู้ใช้งาน (ทดสอบสิทธิ์และมุมมอง)
            </p>
            <div className="max-h-56 space-y-1 overflow-y-auto">
              {members.map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    setCurrentUser(m.id);
                    setUserSwitchOpen(false);
                  }}
                  className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs ${
                    m.id === currentUser.id
                      ? "bg-blue-50 font-semibold text-blue-700"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                    style={{ backgroundColor: m.avatarColor }}
                  >
                    {m.initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate">{m.name}</p>
                    <p className="truncate text-[10px] text-slate-400">
                      {m.role} · {m.title}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="sticky top-0 h-screen">{SidebarContent}</div>
      </aside>

      {/* Mobile Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-white shadow-2xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <button
              onClick={() => setSearchOpen(true)}
              className="flex w-52 items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500 transition hover:border-blue-300 hover:bg-white sm:w-80 md:w-96"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5 text-slate-400" />
                <span className="truncate">
                  Search Everything — งาน แชท ไฟล์ ประกาศ...
                </span>
              </span>
              <kbd className="hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 sm:inline">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/ai"
              className="hidden items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 sm:flex"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Workspace AI</span>
            </Link>

            <button
              onClick={() => setCreateOpen(true)}
              className="flex items-center gap-1.5 rounded-xl bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">สร้างงานใหม่</span>
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotiOpen((v) => !v)}
                className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
              >
                <Bell className="h-4 w-4" />
                {unreadNotiCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                    {unreadNotiCount}
                  </span>
                )}
              </button>

              {notiOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl sm:w-96">
                  <div className="mb-2 flex items-center justify-between px-1">
                    <span className="text-xs font-bold text-slate-900">
                      การแจ้งเตือน ({unreadNotiCount} ใหม่)
                    </span>
                    <button
                      onClick={markAllNotificationsRead}
                      className="flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      อ่านทั้งหมด
                    </button>
                  </div>
                  <div className="max-h-80 space-y-1.5 overflow-y-auto">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        onClick={() => {
                          markNotificationRead(n.id);
                          setNotiOpen(false);
                          router.push(n.href);
                        }}
                        className={`block w-full rounded-xl border px-3 py-2.5 text-left transition ${
                          n.read
                            ? "border-slate-100 bg-white text-slate-500"
                            : "border-blue-100 bg-blue-50/60 text-slate-900"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold">{n.title}</span>
                          <span className="text-[10px] text-slate-400">
                            {n.timestamp}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-600">{n.body}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6">{children}</main>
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
