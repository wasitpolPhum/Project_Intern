"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Database,
  ExternalLink,
  KeyRound,
  LogOut,
  RefreshCw,
  RotateCcw,
  Shield,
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

export default function SettingsPage() {
  const {
    members,
    departments,
    currentUser,
    supabaseStatus,
    lastSyncedAt,
    authUserEmail,
    refreshFromSupabase,
    signInWithSupabase,
    signUpWithSupabase,
    signOutSupabase,
    updateMemberRole,
    resetDemoData,
  } = useWorkspace();

  const [liveStats, setLiveStats] = useState<SupabaseLiveStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);

  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [authMsg, setAuthMsg] = useState<string | null>(null);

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

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthMsg(null);
    const err =
      authMode === "signin"
        ? await signInWithSupabase(email, password)
        : await signUpWithSupabase(email, password, fullName);
    if (err) {
      setAuthMsg(`Error: ${err}`);
    } else {
      setAuthMsg(
        authMode === "signin"
          ? "เข้าสู่ระบบ Supabase Auth สำเร็จ!"
          : "สมัครสมาชิกสำเร็จ (กรุณาเช็กอีเมลยืนยันหากเปิด Email Confirmation)"
      );
      setEmail("");
      setPassword("");
      setFullName("");
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            Workspace / Supabase Live & Access Control
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
            เชื่อมต่อฐานข้อมูล Supabase จริง & ตั้งค่าสิทธิ์ (RBAC)
          </h1>
          <p className="text-sm text-slate-500">
            ตรวจสอบสถานะตารางจริงจาก Supabase PostgreSQL พร้อม Realtime Sync และระบบสมาชิก
          </p>
        </div>

        <button
          onClick={resetDemoData}
          className="flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>รีเซ็ต Local Cache</span>
        </button>
      </div>

      {/* Live Supabase Inspector Card */}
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
                    : "Local Mode"}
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
                ตัวอย่างแถวข้อมูลจริงจากตาราง public.tasks
              </p>
              <div className="overflow-hidden rounded-xl border border-slate-200">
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
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Supabase Auth Panel */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Supabase Authentication (Email / Password)
              </h2>
              <p className="text-xs text-slate-500">
                {authUserEmail
                  ? `เข้าสู่ระบบจริงแล้วในชื่อ: ${authUserEmail}`
                  : "ทดลองสมัครสมาชิกหรือเข้าสู่ระบบผ่าน Supabase Auth จริง"}
              </p>
            </div>
          </div>

          {authUserEmail && (
            <button
              onClick={() => void signOutSupabase()}
              className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>ออกจากระบบ Auth</span>
            </button>
          )}
        </div>

        {!authUserEmail && (
          <form
            onSubmit={handleAuth}
            className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-4"
          >
            {authMode === "signup" && (
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="ชื่อ-นามสกุล"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-600"
              />
            )}
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="อีเมล เช่น phum@workspace.org"
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-600"
            />
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="รหัสผ่าน (อย่างน้อย 6 ตัวอักษร)"
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-600"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 rounded-xl bg-[#1E3A8A] px-4 py-2 text-xs font-bold text-white hover:bg-blue-800"
              >
                {authMode === "signin" ? "Sign In" : "Sign Up"}
              </button>
              <button
                type="button"
                onClick={() =>
                  setAuthMode((m) => (m === "signin" ? "signup" : "signin"))
                }
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                {authMode === "signin" ? "สมัครใหม่" : "มีบัญชีแล้ว"}
              </button>
            </div>
          </form>
        )}

        {authMsg && (
          <p className="mt-2 text-xs font-semibold text-blue-700">{authMsg}</p>
        )}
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
              <span className="rounded-md bg-[#1E3A8A] px-2 py-0.5 text-[11px] font-bold text-white">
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
            รายชื่อสมาชิกในองค์กร ({members.length} คน)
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
                  <td className="px-5 py-3.5 text-slate-600">{deptNames}</td>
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
