"use client";

import React from "react";
import { Database, RotateCcw, Shield, Users } from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { isSupabaseConfigured } from "@/lib/supabase";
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
    updateMemberRole,
    resetDemoData,
  } = useWorkspace();

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            Workspace / Settings & Access Control
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
            ตั้งค่าองค์กร สมาชิก และสิทธิ์การใช้งาน (RBAC)
          </h1>
          <p className="text-sm text-slate-500">
            กำหนดบทบาท 5 ระดับ และเชื่อมต่อฐานข้อมูล Supabase PostgreSQL
          </p>
        </div>

        <button
          onClick={resetDemoData}
          className="flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>รีเซ็ตข้อมูลตัวอย่าง</span>
        </button>
      </div>

      {/* Supabase Status */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Database & Supabase Architecture
              </h2>
              <p className="text-xs text-slate-500">
                รัน <code>supabase/schema.sql</code> แล้วตามด้วย <code>supabase/seed.sql</code> ในโปรเจกต์ <code>wfaxkftytkxzxikactzf</code>
              </p>
            </div>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              supabaseStatus === "connected"
                ? "bg-emerald-50 text-emerald-700"
                : isSupabaseConfigured
                ? "bg-amber-50 text-amber-700"
                : "bg-blue-50 text-blue-700"
            }`}
          >
            {supabaseStatus === "connected"
              ? "Connected & Synced to Supabase"
              : isSupabaseConfigured
              ? "Env Ready (รอ Run schema.sql + seed.sql)"
              : "Interactive Local Mode (รอตั้งค่า .env.local)"}
          </span>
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
