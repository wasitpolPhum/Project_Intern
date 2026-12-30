"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Database,
  ExternalLink,
  KeyRound,
  LogOut,
  RefreshCw,
  Shield,
  User as UserIcon,
  Users,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { isSupabaseConfigured } from "@/lib/supabase";
import { getSupabaseLiveStats, SupabaseLiveStats } from "@/lib/supabaseService";
import { Role } from "@/types/workspace";

const ROLES: Role[] = ["Admin", "Department Head", "Manager", "Member", "Viewer"];

const ROLE_MATRIX = [
  { role: "Admin", desc: "จัดการทั้งระบบ สมาชิก แผนก สิทธิ์ และลบ/เก็บถาวรโครงการ" },
  { role: "Department Head", desc: "จัดการงานและสมาชิกภายในแผนกของตนเอง ตรวจรับงาน" },
  { role: "Manager", desc: "สร้างงาน มอบหมายงาน ติดตามความคืบหน้า และอนุมัติงาน" },
  { role: "Member", desc: "รับงาน ติ๊ก Checklist พูดคุย ส่งผลงาน และดูข้อมูลตามสิทธิ์" },
  { role: "Viewer", desc: "ดูภาพรวมและเอกสารที่ได้รับอนุญาต (Read-only)" },
];

const AVATAR_COLORS = [
  "#0B1C36",
  "#109B68",
  "#2563EB",
  "#7C3AED",
  "#D97706",
  "#DC2626",
  "#0E7490",
];

export default function SettingsPage() {
  const {
    members,
    departments,
    currentUser,
    supabaseStatus,
    lastSyncedAt,
    authUserEmail,
    refreshFromSupabase,
    signOutSupabase,
    updateMemberRole,
    updateCurrentProfile,
  } = useWorkspace();

  const [liveStats, setLiveStats] = useState<SupabaseLiveStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [profileName, setProfileName] = useState(currentUser.name);
  const [profileTitle, setProfileTitle] = useState(currentUser.title);
  const [profileColor, setProfileColor] = useState(currentUser.avatarColor || "#0B1C36");
  const [profileSaved, setProfileSaved] = useState(false);

  useEffect(() => {
    setProfileName(currentUser.name);
    setProfileTitle(currentUser.title);
    setProfileColor(currentUser.avatarColor || "#0B1C36");
  }, [currentUser.name, currentUser.title, currentUser.avatarColor]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileName.trim()) return;
    updateCurrentProfile({
      name: profileName.trim(),
      title: profileTitle.trim(),
      avatarColor: profileColor,
    });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2500);
  };

  const loadStats = async () => {
    setLoadingStats(true);
    await refreshFromSupabase();
    const stats = await getSupabaseLiveStats();
    setLiveStats(stats);
    setLoadingStats(false);
  };

  useEffect(() => {
    void loadStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            ตั้งค่าโปรไฟล์และสิทธิ์ผู้ใช้งาน (RBAC)
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            แก้ไขข้อมูลส่วนตัว จัดการบทบาทสมาชิก และตรวจสอบการเชื่อมต่อระบบ
          </p>
        </div>

        <button
          onClick={() => void signOutSupabase()}
          className="flex items-center gap-1.5 self-start rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>ออกจากระบบ</span>
        </button>
      </div>

      {/* Personal Profile Editor */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <UserIcon className="h-4 w-4 text-[#109B68]" />
            แก้ไขโปรไฟล์ส่วนตัว
          </h2>
          {profileSaved && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-[#0D875A]">
              <CheckCircle2 className="h-3 w-3" />
              บันทึกข้อมูลแล้ว
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-end">
          <div className="flex items-center gap-3 sm:col-span-4">
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white shadow-sm"
              style={{ backgroundColor: profileColor }}
            >
              {(profileName || currentUser.name).replace(/\s+/g, "").slice(0, 2).toUpperCase() || "WS"}
            </span>
            <div className="min-w-0 flex-1">
              <label className="mb-1 block text-[11px] font-bold text-slate-500">
                ชื่อ-นามสกุล
              </label>
              <input
                required
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold outline-none focus:border-[#109B68]"
              />
            </div>
          </div>
          <div className="sm:col-span-4">
            <label className="mb-1 block text-[11px] font-bold text-slate-500">
              ตำแหน่ง / บทบาทหน้าที่
            </label>
            <input
              value={profileTitle}
              onChange={(e) => setProfileTitle(e.target.value)}
              placeholder="เช่น นักศึกษา, Designer, Developer"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold outline-none focus:border-[#109B68]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-[11px] font-bold text-slate-500">
              สีโปรไฟล์
            </label>
            <div className="flex flex-wrap gap-1.5">
              {AVATAR_COLORS.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => setProfileColor(col)}
                  className={`h-6 w-6 rounded-full transition ${
                    profileColor === col ? "ring-2 ring-[#109B68] ring-offset-2" : ""
                  }`}
                  style={{ backgroundColor: col }}
                  aria-label={`เลือกสี ${col}`}
                />
              ))}
            </div>
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full rounded-xl bg-[#109B68] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#0D875A]"
            >
              บันทึกโปรไฟล์
            </button>
          </div>
        </div>
      </form>

      {/* Live Supabase Inspector Card (Admin Only) */}
      {currentUser.role === "Admin" && (
      <div className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-card">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-slate-900">
                  Supabase Live Database Inspector
                </h2>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    supabaseStatus === "connected"
                      ? "bg-emerald-100 text-emerald-800"
                      : isSupabaseConfigured
                      ? "bg-amber-100 text-amber-800"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  <CheckCircle2 className="h-3 w-3" />
                  {supabaseStatus === "connected"
                    ? "Connected & Synced"
                    : isSupabaseConfigured
                    ? "Configured (Checking...)"
                    : "Disconnected"}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Endpoint:{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px]">
                  https://wfaxkftytkxzxikactzf.supabase.co
                </code>
                {liveStats && !liveStats.error && (
                  <span className="ml-2 font-semibold text-emerald-700">
                    · Latency {liveStats.latencyMs} ms
                  </span>
                )}
                {lastSyncedAt && (
                  <span className="ml-2 text-slate-400">
                    · Last Sync: {lastSyncedAt}
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href="https://supabase.com/dashboard/project/wfaxkftytkxzxikactzf/editor"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>เปิด Table Editor</span>
            </a>
            <button
              onClick={() => void loadStats()}
              disabled={loadingStats}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingStats ? "animate-spin" : ""}`}
              />
              <span>ดึงข้อมูลสดจาก Supabase</span>
            </button>
          </div>
        </div>

        {liveStats?.error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            เกิดข้อผิดพลาดในการเชื่อม Supabase: {liveStats.error}
          </div>
        )}

        {liveStats && !liveStats.error && (
          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Live Table Row Counts */}
            <div className="lg:col-span-5">
              <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                จำนวนข้อมูลจริงในตาราง PostgreSQL (Live Count)
              </p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-2">
                {[
                  { label: "profiles", count: liveStats.counts.profiles },
                  { label: "departments", count: liveStats.counts.departments },
                  { label: "tasks", count: liveStats.counts.tasks },
                  { label: "messages", count: liveStats.counts.messages },
                  { label: "files", count: liveStats.counts.files },
                  { label: "announcements", count: liveStats.counts.announcements },
                  { label: "activity_logs", count: liveStats.counts.activityLogs },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2"
                  >
                    <code className="text-[11px] font-semibold text-slate-700">
                      public.{item.label}
                    </code>
                    <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-extrabold text-emerald-800">
                      {item.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Live Tasks Rows Preview from Supabase */}
            <div className="lg:col-span-7">
              <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                ข้อมูลงานจริงจากตาราง public.tasks
              </p>
              <div className="overflow-hidden rounded-xl border border-slate-200">
                {liveStats.recentTasks.length === 0 ? (
                  <div className="bg-slate-50 p-6 text-center text-xs text-slate-500">
                    ยังไม่มีงานในตาราง public.tasks (0 แถว) — ลองกด &quot;+ สร้างงานใหม่&quot; ด้านบน แล้วกลับมากดดึงข้อมูลสดได้เลยครับ
                  </div>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-100 bg-slate-50 text-[10px] font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-2">code</th>
                        <th className="px-3 py-2">title</th>
                        <th className="px-3 py-2">status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {liveStats.recentTasks.map((rt) => (
                        <tr key={rt.id} className="bg-white">
                          <td className="px-3 py-2 font-mono font-bold text-blue-700">
                            {rt.code}
                          </td>
                          <td className="px-3 py-2 font-medium text-slate-800">
                            {rt.title}
                          </td>
                          <td className="px-3 py-2">
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                              {rt.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
      )}

      {/* Authenticated Session Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Supabase Authenticated Session
              </h2>
              <p className="text-xs text-slate-600">
                ผู้ใช้งานจริง: <strong>{currentUser.name}</strong> ({authUserEmail}) · สิทธิ์:{" "}
                <span className="font-bold text-blue-700">{currentUser.role}</span>
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                Auth User ID: {currentUser.id}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Role Matrix */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-900">
          <Shield className="h-4 w-4 text-blue-600" />
          ตารางสิทธิ์ผู้ใช้งาน (Role-Based Access Control)
        </h2>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {ROLE_MATRIX.map((r) => (
            <div
              key={r.role}
              className="rounded-xl border border-slate-100 bg-slate-50 p-3.5"
            >
              <span className="rounded-md bg-[#0B1C36] px-2 py-0.5 text-[11px] font-bold text-white">
                {r.role}
              </span>
              <p className="mt-2 text-xs text-slate-600">{r.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Member Management Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-card">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <Users className="h-4 w-4 text-blue-600" />
            รายชื่อสมาชิกจริงที่ลงทะเบียนในระบบ ({members.length} คน)
          </h2>
          <span className="text-xs text-slate-400">
            บัญชีปัจจุบัน: {currentUser.name} ({currentUser.role})
          </span>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3">สมาชิก</th>
              <th className="px-5 py-3">ตำแหน่ง</th>
              <th className="px-5 py-3">แผนกที่สังกัด</th>
              <th className="px-5 py-3">บทบาท (Role)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {members.map((m) => {
              const deptNames = departments
                .filter((d) => m.departmentIds.includes(d.id))
                .map((d) => d.name)
                .join(", ");
              return (
                <tr key={m.id}>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white"
                        style={{ backgroundColor: m.avatarColor }}
                      >
                        {m.initials}
                      </span>
                      <div>
                        <p className="font-bold text-slate-900">{m.name}</p>
                        <p className="text-[11px] text-slate-400">{m.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">{m.title}</td>
                  <td className="px-5 py-3.5 text-slate-600">{deptNames || "-"}</td>
                  <td className="px-5 py-3.5">
                    <select
                      value={m.role}
                      disabled={currentUser.role !== "Admin"}
                      onChange={(e) =>
                        updateMemberRole(m.id, e.target.value as Role)
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 disabled:bg-slate-50 disabled:text-slate-400"
                    >
                      {ROLES.map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
