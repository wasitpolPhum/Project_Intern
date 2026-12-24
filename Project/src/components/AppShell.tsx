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
  ChevronRight,
  FolderOpen,
  KanbanSquare,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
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
import { BrandMark } from "@/components/BrandMark";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    currentUser,
    channels,
    tasks,
    notifications,
    supabaseStatus,
    signOutSupabase,
    markNotificationRead,
    markAllNotificationsRead,
  } = useWorkspace();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [notiOpen, setNotiOpen] = useState(false);
  const [showMoreTools, setShowMoreTools] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem("workspace_sidebar_collapsed") === "1") {
        setSidebarCollapsed(true);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("workspace_sidebar_collapsed", next ? "1" : "0");
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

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

  const primaryNav = [
    { href: "/dashboard", label: "หน้าแรก", icon: LayoutDashboard },
    { href: "/my-tasks", label: "งานของฉัน", icon: CheckSquare },
    {
      href: "/tasks",
      label: "บอร์ดงานทั้งหมด",
      icon: KanbanSquare,
      badge: pendingReviewCount > 0 ? pendingReviewCount : undefined,
    },
    { href: "/departments", label: "กลุ่มงานและทีม", icon: Building2 },
    {
      href: "/chat",
      label: "แชททีม",
      icon: MessageSquare,
      badge: unreadChatCount > 0 ? unreadChatCount : undefined,
    },
    { href: "/announcements", label: "ประกาศ", icon: Megaphone },
  ];

  const secondaryNav = [
    { href: "/calendar", label: "ปฏิทินงาน", icon: Calendar },
    { href: "/files", label: "คลังไฟล์เอกสาร", icon: FolderOpen },
    { href: "/knowledge", label: "คลังโน้ต & สรุปงาน", icon: BookOpen },
    { href: "/ai", label: "ผู้ช่วย AI", icon: Sparkles },
    { href: "/reports", label: "รายงานผล", icon: BarChart3 },
    { href: "/settings", label: "ตั้งค่า", icon: Settings },
  ];

  const renderNavLink = (
    item: {
      href: string;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: number;
    },
    collapsed = false
  ) => {
    const Icon = item.icon;
    const active =
      item.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        title={collapsed ? item.label : undefined}
        onClick={() => setMobileOpen(false)}
        className={`flex items-center ${
          collapsed ? "justify-center px-2" : "justify-between px-3.5"
        } rounded-xl py-2.5 text-sm font-medium transition ${
          active
            ? "bg-[#1E3A8A] font-semibold text-white shadow-sm"
            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        }`}
      >
        <span className="relative flex items-center gap-3">
          <Icon
            className={`h-4 w-4 shrink-0 ${
              active ? "text-blue-200" : "text-slate-400"
            }`}
          />
          {!collapsed && <span>{item.label}</span>}
          {collapsed && item.badge !== undefined && (
            <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
              {item.badge}
            </span>
          )}
        </span>
        {!collapsed && item.badge !== undefined && (
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-bold ${
              active ? "bg-white/20 text-white" : "bg-blue-50 text-blue-700"
            }`}
          >
            {item.badge}
          </span>
        )}
      </Link>
    );
  };

  const renderSidebar = (collapsed: boolean) => (
    <div className="flex h-full flex-col bg-white">
      {/* Brand + Collapse Button */}
      <div
        className={`flex items-center ${
          collapsed ? "justify-center px-2" : "justify-between px-4"
        } border-b border-slate-100 py-4`}
      >
        {!collapsed && (
          <Link href="/dashboard" className="flex min-w-0 items-center gap-3">
            <BrandMark size={36} className="rounded-xl shadow-sm" />
            <div className="min-w-0">
              <p className="truncate text-base font-bold tracking-tight text-slate-900">
                WORKSPACE
              </p>
              <p className="truncate text-xs text-slate-400">จัดการงานและทีม</p>
            </div>
          </Link>
        )}

        <button
          type="button"
          onClick={toggleSidebarCollapsed}
          title={collapsed ? "ขยายแถบเมนู" : "พับแถบเมนู"}
          aria-label={collapsed ? "ขยายแถบเมนู" : "พับแถบเมนู"}
          className="hidden rounded-xl border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 lg:inline-flex"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>

        <button
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary Quick Create Button in Sidebar */}
      <div className={collapsed ? "px-2.5 pt-4" : "px-4 pt-4"}>
        <button
          onClick={() => {
            setMobileOpen(false);
            setCreateOpen(true);
          }}
          title="สร้างงานใหม่"
          className={`flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E3A8A] ${
            collapsed ? "px-2 py-2.5" : "px-4 py-2.5"
          } text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800`}
        >
          <Plus className="h-4 w-4 shrink-0" />
          {!collapsed && <span>สร้างงานใหม่</span>}
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
        <div>
          {!collapsed && (
            <p className="mb-1.5 px-3 text-xs font-semibold text-slate-400">
              เมนูหลัก
            </p>
          )}
          <div className="space-y-1">
            {primaryNav.map((item) => renderNavLink(item, collapsed))}
          </div>
        </div>

        <div>
          {!collapsed ? (
            <button
              type="button"
              onClick={() => setShowMoreTools((v) => !v)}
              className="mb-1.5 flex w-full items-center justify-between px-3 text-xs font-semibold text-slate-400 hover:text-slate-600"
            >
              <span>เครื่องมือเสริม</span>
              {showMoreTools ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </button>
          ) : (
            <div className="mx-2 my-2 border-t border-slate-100" />
          )}
          {(collapsed || showMoreTools) && (
            <div className="space-y-1">
              {secondaryNav.map((item) => renderNavLink(item, collapsed))}
            </div>
          )}
        </div>
      </nav>

      {/* Real Logged-in User Footer */}
      <div className="border-t border-slate-100 p-2.5">
        {collapsed ? (
          <div className="flex flex-col items-center gap-2">
            <span
              title={`${currentUser.name} (${currentUser.role})`}
              className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: currentUser.avatarColor }}
            >
              {currentUser.initials}
            </span>
            <button
              onClick={() => void signOutSupabase()}
              title="ออกจากระบบ"
              className="rounded-xl p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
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
                <p className="flex items-center gap-1.5 truncate text-xs text-slate-500">
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      supabaseStatus === "connected"
                        ? "bg-emerald-500"
                        : "bg-slate-400"
                    }`}
                  />
                  <span className="truncate">{currentUser.role}</span>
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
        )}
      </div>
    </div>
  );

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-[#F8FAFC] md:h-auto md:min-h-screen md:overflow-visible">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-slate-200 bg-white transition-all duration-200 lg:block ${
          sidebarCollapsed ? "w-[74px]" : "w-64"
        }`}
      >
        <div
          className={`sticky top-0 h-screen transition-all duration-200 ${
            sidebarCollapsed ? "w-[74px]" : "w-64"
          }`}
        >
          {renderSidebar(sidebarCollapsed)}
        </div>
      </aside>

      {/* Mobile Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[82vw] bg-white shadow-2xl">
            {renderSidebar(false)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3 backdrop-blur-md sm:gap-4 sm:px-6">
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

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              href="/ai"
              aria-label="ถาม AI"
              className="flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 p-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 md:px-3.5 md:py-2"
            >
              <Sparkles className="h-4 w-4" />
              <span className="hidden md:inline">ถาม AI</span>
            </Link>

            <button
              onClick={() => setCreateOpen(true)}
              className="flex items-center gap-1.5 rounded-xl bg-[#1E3A8A] px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 sm:px-4"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">สร้างงาน</span>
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
                <div className="fixed inset-x-3 top-16 z-40 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96">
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
        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 pb-5 sm:p-6 md:overflow-visible md:pb-8">
          {children}
        </main>

        {/* Mobile Bottom Navigation Bar (Docked in Flex Shell — never floats on iOS) */}
        <nav className="z-30 flex shrink-0 items-center justify-around border-t border-slate-200 bg-white px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 md:hidden">
          {[
            { href: "/dashboard", label: "หน้าแรก", icon: LayoutDashboard },
            { href: "/my-tasks", label: "งานฉัน", icon: CheckSquare },
            { href: "/tasks", label: "บอร์ดงาน", icon: KanbanSquare },
            { href: "/departments", label: "กลุ่มงาน", icon: Building2 },
            {
              href: "/chat",
              label: "แชท",
              icon: MessageSquare,
              badge: unreadChatCount > 0 ? unreadChatCount : undefined,
            },
          ].map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex min-w-[3.4rem] flex-col items-center gap-0.5 rounded-xl px-2 py-1 text-[11px] font-semibold transition ${
                  active ? "text-[#1E3A8A]" : "text-slate-500"
                }`}
              >
                <span className="relative">
                  <Icon
                    className={`h-5 w-5 ${
                      active ? "text-[#1E3A8A]" : "text-slate-400"
                    }`}
                  />
                  {item.badge !== undefined && (
                    <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                      {item.badge}
                    </span>
                  )}
                </span>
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
