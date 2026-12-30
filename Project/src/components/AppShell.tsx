"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  Calendar,
  CheckCheck,
  CheckSquare,
  FolderOpen,
  HelpCircle,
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

const PAGE_TITLES: Array<{ prefix: string; title: string; subtitle: string }> = [
  { prefix: "/dashboard", title: "หน้าหลัก WORKSPACE", subtitle: "ภาพรวมงาน กิจกรรม และกำหนดการสำคัญวันนี้" },
  { prefix: "/my-tasks", title: "งานของฉัน", subtitle: "รายการงานที่ได้รับมอบหมายและงานต้องติดตาม" },
  { prefix: "/departments", title: "ทีมและแชท", subtitle: "จัดการงาน ไฟล์ และห้องพูดคุยของแต่ละทีม" },
  { prefix: "/chat", title: "แชททีม", subtitle: "สื่อสารและแปลงข้อความสำคัญเป็นงานได้ทันที" },
  { prefix: "/tasks", title: "บอร์ดงานทั้งหมด", subtitle: "ติดตามสถานะงานทุกทีมในมุมมอง Kanban และรายการ" },
  { prefix: "/knowledge", title: "คลังความรู้ & ส่งต่องาน", subtitle: "คู่มือ SOP FAQ วิธีแก้ปัญหา ประวัติการตัดสินใจ และ Handover" },
  { prefix: "/calendar", title: "ปฏิทินงาน", subtitle: "กำหนดส่งและกิจกรรมสำคัญของทุกทีม" },
  { prefix: "/announcements", title: "ประกาศองค์กร", subtitle: "ข่าวสารสำคัญพร้อมติดตามผู้รับทราบ" },
  { prefix: "/files", title: "คลังไฟล์เอกสาร", subtitle: "จัดเก็บเอกสารแยกตามทีมพร้อมประวัติเวอร์ชัน" },
  { prefix: "/ai", title: "WORKSPACE AI Assistant", subtitle: "ผู้ช่วยค้นหาความรู้ สรุปงาน และวิเคราะห์ข้อมูลจริง" },
  { prefix: "/reports", title: "รายงานผลการทำงาน", subtitle: "ภาพรวมความคืบหน้าและงานติดปัญหาของทุกทีม" },
  { prefix: "/settings", title: "ตั้งค่าองค์กร", subtitle: "จัดการสมาชิก บทบาท และสิทธิ์การใช้งาน" },
];

function TeamRailItems({
  pathname,
  departments,
}: {
  pathname: string;
  departments: Array<{ id: string; name: string; shortName: string; color: string }>;
}) {
  const searchParams = useSearchParams();
  const activeGroupId = pathname.startsWith("/departments")
    ? searchParams.get("group")
    : null;

  return (
    <>
      {departments.slice(0, 7).map((dept) => {
        const label = (dept.shortName || dept.name).slice(0, 3).toUpperCase();
        const active = activeGroupId === dept.id;
        return (
          <Link
            key={dept.id}
            href={`/departments?group=${dept.id}`}
            title={dept.name}
            className={`relative flex h-10 w-10 items-center justify-center rounded-xl text-[11px] font-bold text-white transition hover:scale-105 ${
              active
                ? "ring-2 ring-[#109B68] ring-offset-2 ring-offset-[#061224]"
                : "opacity-90 hover:opacity-100 hover:ring-2 hover:ring-[#109B68]/70"
            }`}
            style={{ backgroundColor: dept.color || "#0B1C36" }}
          >
            {active && (
              <span className="absolute -left-2.5 h-5 w-1 rounded-r-full bg-[#109B68]" />
            )}
            {label}
          </Link>
        );
      })}
    </>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/dashboard";
  const router = useRouter();
  const {
    currentUser,
    members,
    departments,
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

  const unreadChatCount = channels.reduce((sum, ch) => sum + ch.unreadCount, 0);
  const unreadNotiCount = notifications.filter((n) => !n.read).length;
  const myOpenCount = tasks.filter(
    (t) =>
      t.status !== "Completed" &&
      (t.assigneeIds.includes(currentUser.id) || t.reviewerId === currentUser.id)
  ).length;

  const pageMeta =
    PAGE_TITLES.find((p) => pathname === p.prefix || pathname.startsWith(p.prefix + "/")) ?? {
      title: "WORKSPACE",
      subtitle: "ศูนย์กลางการทำงานขององค์กรและทีม",
    };

  const coreNav = [
    {
      href: "/dashboard",
      label: "หน้าหลัก",
      sub: "ภาพรวมและกิจกรรม",
      icon: LayoutDashboard,
      match: (p: string) => p === "/dashboard",
    },
    {
      href: "/my-tasks",
      label: "งานของฉัน",
      sub: "งานที่ได้รับมอบหมาย",
      icon: CheckSquare,
      badge: myOpenCount > 0 ? myOpenCount : undefined,
      match: (p: string) => p.startsWith("/my-tasks"),
    },
    {
      href: "/departments",
      label: "ทีมและแชท",
      sub: "แผนกและการสื่อสาร",
      icon: MessageSquare,
      badge: unreadChatCount > 0 ? unreadChatCount : undefined,
      match: (p: string) => p.startsWith("/departments") || p.startsWith("/chat"),
    },
    {
      href: "/knowledge",
      label: "คลังความรู้",
      sub: "เอกสารและคู่มือ",
      icon: BookOpen,
      match: (p: string) => p.startsWith("/knowledge"),
    },
    {
      href: "/calendar",
      label: "ปฏิทิน",
      sub: "กำหนดส่งและกิจกรรม",
      icon: Calendar,
      match: (p: string) => p.startsWith("/calendar"),
    },
    {
      href: "/announcements",
      label: "ประกาศ",
      sub: "ข่าวสารองค์กร",
      icon: Megaphone,
      match: (p: string) => p.startsWith("/announcements"),
    },
    {
      href: "/ai",
      label: "AI Assistant",
      sub: "ผู้ช่วยค้นหาและสรุปงาน",
      icon: Sparkles,
      match: (p: string) => p.startsWith("/ai"),
    },
  ];

  const quickTools = [
    { href: "/tasks", label: "บอร์ดงาน", icon: KanbanSquare },
    { href: "/files", label: "ไฟล์", icon: FolderOpen },
    { href: "/reports", label: "รายงาน", icon: BarChart3 },
  ];

  const renderNavContent = (collapsed: boolean, onCloseMobile?: () => void) => (
    <div className="flex h-full flex-col bg-[#0B1C36] text-slate-200">
      {/* Header */}
      <div
        className={`flex h-16 shrink-0 items-center ${
          collapsed ? "justify-center px-2" : "justify-between px-4"
        } border-b border-white/10`}
      >
        {!collapsed && (
          <Link
            href="/dashboard"
            onClick={onCloseMobile}
            className="min-w-0 flex-1"
          >
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#109B68]" />
              <p className="truncate text-sm font-bold tracking-wide text-white">
                WORKSPACE
              </p>
            </div>
            <p className="mt-0.5 truncate pl-4 text-[11px] text-slate-400">
              My Organization · {members.length} สมาชิก
            </p>
          </Link>
        )}

        <button
          type="button"
          onClick={toggleSidebarCollapsed}
          title={collapsed ? "ขยายแถบเมนู" : "พับแถบเมนู"}
          aria-label={collapsed ? "ขยายแถบเมนู" : "พับแถบเมนู"}
          className="hidden rounded-lg border border-white/10 p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white lg:inline-flex"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="ปิดเมนู"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Mobile Team Quick Chips */}
      {onCloseMobile && (
        <div className="border-b border-white/10 px-3 py-3 lg:hidden">
          <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            ทีมของคุณ
          </p>
          <div className="flex flex-wrap gap-1.5">
            {departments.slice(0, 6).map((d) => (
              <Link
                key={d.id}
                href={`/departments?group=${d.id}`}
                onClick={onCloseMobile}
                className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-[#109B68]"
              >
                {d.shortName || d.name.slice(0, 4)}
              </Link>
            ))}
            <Link
              href="/departments?create=1"
              onClick={onCloseMobile}
              className="inline-flex items-center gap-1 rounded-lg border border-dashed border-white/25 px-2 py-1 text-xs text-slate-300"
            >
              <Plus className="h-3 w-3" />
              สร้างทีม
            </Link>
          </div>
        </div>
      )}

      {/* 7 Core Navigation Items */}
      <nav className={`flex-1 space-y-1 overflow-y-auto py-4 ${collapsed ? "px-2" : "px-3"}`}>
        {coreNav.map((item) => {
          const Icon = item.icon;
          const active = item.match(pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              onClick={onCloseMobile}
              className={`group relative flex items-center ${
                collapsed ? "justify-center px-2 py-2.5" : "justify-between px-3 py-2.5"
              } rounded-xl transition ${
                active
                  ? "bg-[#109B68] text-white shadow-sm"
                  : "text-slate-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    active ? "text-white" : "text-slate-400 group-hover:text-white"
                  }`}
                />
                {!collapsed && (
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold leading-tight">
                      {item.label}
                    </p>
                    <p
                      className={`mt-0.5 truncate text-[11px] leading-tight ${
                        active ? "text-emerald-100" : "text-slate-400"
                      }`}
                    >
                      {item.sub}
                    </p>
                  </div>
                )}
              </div>

              {item.badge !== undefined && !collapsed && (
                <span
                  className={`ml-2 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    active
                      ? "bg-white/25 text-white"
                      : "bg-[#109B68] text-white"
                  }`}
                >
                  {item.badge}
                </span>
              )}
              {item.badge !== undefined && collapsed && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#109B68] ring-2 ring-[#0B1C36]" />
              )}
            </Link>
          );
        })}

        {/* Quick Tools Strip (keeps Kanban, Files, Reports 1 click away) */}
        {!collapsed && (
          <div className="pt-4">
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              เครื่องมือลัด
            </p>
            <div className="grid grid-cols-3 gap-1.5 px-1">
              {quickTools.map((tool) => {
                const TIcon = tool.icon;
                const active = pathname.startsWith(tool.href);
                return (
                  <Link
                    key={tool.href}
                    href={tool.href}
                    onClick={onCloseMobile}
                    className={`flex flex-col items-center gap-1 rounded-xl px-1.5 py-2 text-[11px] font-medium transition ${
                      active
                        ? "bg-white/15 text-white"
                        : "bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <TIcon className="h-3.5 w-3.5" />
                    <span className="truncate">{tool.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      {/* Footer: Settings + Sign Out */}
      <div className={`shrink-0 border-t border-white/10 py-3 ${collapsed ? "px-2" : "px-3"}`}>
        <Link
          href="/settings"
          title={collapsed ? "ตั้งค่าองค์กร" : undefined}
          onClick={onCloseMobile}
          className={`flex items-center ${
            collapsed ? "justify-center px-2" : "gap-3 px-3"
          } rounded-xl py-2.5 text-sm font-medium transition ${
            pathname.startsWith("/settings")
              ? "bg-[#109B68] text-white"
              : "text-slate-300 hover:bg-white/10 hover:text-white"
          }`}
        >
          <Settings className="h-4 w-4 shrink-0" />
          {!collapsed && <span className="truncate">ตั้งค่าองค์กร</span>}
        </Link>

        <button
          type="button"
          onClick={() => void signOutSupabase()}
          title={collapsed ? "ออกจากระบบ" : undefined}
          className={`mt-1 flex w-full items-center ${
            collapsed ? "justify-center px-2" : "gap-3 px-3"
          } rounded-xl py-2 text-xs font-medium text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300`}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && (
            <span className="flex min-w-0 flex-1 items-center justify-between">
              <span className="truncate">ออกจากระบบ</span>
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  supabaseStatus === "connected" ? "bg-emerald-400" : "bg-slate-500"
                }`}
              />
            </span>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-[#F6F8FB] md:h-auto md:min-h-screen md:overflow-visible">
      {/* Desktop Dual-Rail Sidebar */}
      <aside className="hidden shrink-0 lg:flex">
        <div className="sticky top-0 flex h-screen">
          {/* Far-Left Dark Team Switcher Rail */}
          <div className="flex w-[68px] shrink-0 flex-col items-center justify-between border-r border-white/10 bg-[#061224] py-3.5">
            <div className="flex w-full flex-col items-center gap-2.5 overflow-y-auto px-2 pb-2">
              <Link
                href="/dashboard"
                title="WORKSPACE หน้าหลัก"
                className="mb-1 transition hover:scale-105"
              >
                <BrandMark size={38} className="rounded-xl ring-1 ring-white/15" />
              </Link>

              <Link
                href="/dashboard"
                title="ภาพรวมทุกทีม"
                className={`flex h-10 w-10 items-center justify-center rounded-xl text-[11px] font-bold tracking-wide transition ${
                  pathname === "/dashboard"
                    ? "bg-[#109B68] text-white shadow-sm"
                    : "bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white"
                }`}
              >
                ALL
              </Link>

              <div className="my-0.5 h-px w-6 bg-white/10" />

              <Suspense fallback={null}>
                <TeamRailItems pathname={pathname} departments={departments} />
              </Suspense>

              <Link
                href="/departments?create=1"
                title="สร้างทีมใหม่"
                aria-label="สร้างทีมใหม่"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-dashed border-white/25 text-slate-400 transition hover:border-[#109B68] hover:bg-[#109B68]/15 hover:text-emerald-300"
              >
                <Plus className="h-4 w-4" />
              </Link>
            </div>

            <div className="flex flex-col items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setNotiOpen((v) => !v)}
                title="การแจ้งเตือน"
                aria-label="การแจ้งเตือน"
                className="relative flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <Bell className="h-[18px] w-[18px]" />
                {unreadNotiCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {unreadNotiCount}
                  </span>
                )}
              </button>

              <Link
                href="/"
                title="ดูหน้าแนะนำ WORKSPACE"
                aria-label="ดูหน้าแนะนำ WORKSPACE"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <HelpCircle className="h-[18px] w-[18px]" />
              </Link>

              <Link
                href="/settings"
                title={`${currentUser.name} (${currentUser.role})`}
                className="relative mt-1"
              >
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white ring-2 ring-white/15"
                  style={{ backgroundColor: currentUser.avatarColor }}
                >
                  {currentUser.initials}
                </span>
                <span
                  className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[#061224] ${
                    supabaseStatus === "connected" ? "bg-emerald-400" : "bg-slate-400"
                  }`}
                />
              </Link>
            </div>
          </div>

          {/* Secondary Dark-Navy Navigation Rail */}
          <div
            className={`transition-all duration-200 ${
              sidebarCollapsed ? "w-[74px]" : "w-[232px]"
            }`}
          >
            {renderNavContent(sidebarCollapsed)}
          </div>
        </div>
      </aside>

      {/* Mobile Dark-Navy Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[82vw] shadow-2xl">
            {renderNavContent(false, () => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Notification Popover (shared by rail bell + mobile header bell) */}
      {notiOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setNotiOpen(false)}
          />
          <div className="fixed bottom-20 left-4 z-50 w-[min(92vw,340px)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl lg:left-[76px] lg:bottom-16">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <p className="text-sm font-bold text-slate-900">การแจ้งเตือน</p>
              <button
                onClick={markAllNotificationsRead}
                className="flex items-center gap-1 text-xs font-semibold text-[#109B68] hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                อ่านทั้งหมด
              </button>
            </div>
            <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
              {notifications.length === 0 ? (
                <p className="px-4 py-8 text-center text-xs text-slate-400">
                  ยังไม่มีการแจ้งเตือนใหม่
                </p>
              ) : (
                notifications.slice(0, 10).map((n) => (
                  <button
                    key={n.id}
                    onClick={() => {
                      markNotificationRead(n.id);
                      setNotiOpen(false);
                      router.push(n.href);
                    }}
                    className={`w-full px-4 py-3 text-left transition hover:bg-slate-50 ${
                      !n.read ? "bg-emerald-50/50" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900">{n.title}</p>
                      <span className="shrink-0 text-[11px] text-slate-400">
                        {n.timestamp}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{n.body}</p>
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}

      {/* Main Content Column */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Crisp Minimal White Topbar with 3 Focused Controls */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-3 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="เปิดเมนู"
              className="shrink-0 rounded-xl border border-slate-200 p-2 text-slate-600 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-base font-bold text-slate-900 sm:text-lg">
                {pageMeta.title}
              </p>
              <p className="hidden truncate text-xs text-slate-500 sm:block">
                {pageMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* 1. Global Search */}
            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500 transition hover:border-emerald-400 hover:bg-white sm:w-64 sm:justify-between md:w-72"
            >
              <span className="flex min-w-0 items-center gap-2 truncate">
                <Search className="h-4 w-4 shrink-0 text-slate-400" />
                <span className="hidden truncate sm:inline">ค้นหางาน ข้อความ เอกสาร...</span>
              </span>
              <kbd className="hidden shrink-0 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-medium text-slate-400 md:inline">
                Ctrl K
              </kbd>
            </button>

            {/* Mobile Bell */}
            <button
              type="button"
              onClick={() => setNotiOpen((v) => !v)}
              aria-label="การแจ้งเตือน"
              className="relative rounded-xl border border-slate-200 p-2 text-slate-600 lg:hidden"
            >
              <Bell className="h-4 w-4" />
              {unreadNotiCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {unreadNotiCount}
                </span>
              )}
            </button>

            {/* 2. Ask AI */}
            <Link
              href="/ai"
              className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-[#0D875A] sm:inline-flex"
            >
              <Sparkles className="h-4 w-4 text-[#109B68]" />
              <span>ถาม AI</span>
            </Link>

            {/* 3. Create Task */}
            <button
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#109B68] px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0D875A] sm:px-4"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">สร้างงาน</span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="min-h-0 flex-1 overflow-y-auto px-3 py-4 pb-6 sm:px-6 sm:py-6 md:overflow-visible">
          {children}
        </main>

        {/* Docked Mobile Bottom Navigation Bar */}
        <nav className="z-30 flex shrink-0 items-center justify-around border-t border-slate-200 bg-white px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 md:hidden">
          {[
            { href: "/dashboard", label: "หน้าหลัก", icon: LayoutDashboard, match: (p: string) => p === "/dashboard" },
            { href: "/my-tasks", label: "งานฉัน", icon: CheckSquare, match: (p: string) => p.startsWith("/my-tasks") },
            {
              href: "/departments",
              label: "ทีมและแชท",
              icon: Building2,
              badge: unreadChatCount > 0 ? unreadChatCount : undefined,
              match: (p: string) => p.startsWith("/departments") || p.startsWith("/chat"),
            },
            { href: "/knowledge", label: "ความรู้", icon: BookOpen, match: (p: string) => p.startsWith("/knowledge") },
            { href: "/ai", label: "AI", icon: Sparkles, match: (p: string) => p.startsWith("/ai") },
          ].map((item) => {
            const Icon = item.icon;
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex min-w-[3.4rem] flex-col items-center gap-0.5 rounded-xl px-2 py-1 text-[11px] font-semibold transition ${
                  active ? "text-[#109B68]" : "text-slate-500"
                }`}
              >
                <span className="relative">
                  <Icon className="h-5 w-5" />
                  {item.badge !== undefined && (
                    <span className="absolute -right-2 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#109B68] px-1 text-[10px] font-bold text-white">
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
