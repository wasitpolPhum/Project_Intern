"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Database,
  Lock,
  Mail,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { fetchPublicDepartments } from "@/lib/supabaseService";
import { Department } from "@/types/workspace";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const {
    authLoading,
    authUserEmail,
    signInWithSupabase,
    signUpWithSupabase,
  } = useWorkspace();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [departments, setDepartments] = useState<Department[]>([]);
  const [fullName, setFullName] = useState("");
  const [title, setTitle] = useState("");
  const [departmentId, setDepartmentId] = useState("dept-ops");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    void fetchPublicDepartments().then((list) => {
      if (list.length > 0) {
        setDepartments(list);
        setDepartmentId(list[0].id);
      }
    });
  }, []);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1E3A8A] text-lg font-extrabold text-white shadow-md">
            W
          </div>
          <p className="text-sm font-bold text-slate-700">
            กำลังเชื่อมต่อ WORKSPACE & Supabase Auth...
          </p>
        </div>
      </div>
    );
  }

  if (authUserEmail) {
    return <>{children}</>;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);

    if (mode === "signin") {
      const err = await signInWithSupabase(email.trim(), password);
      if (err) {
        setErrorMsg(err);
      }
    } else {
      const res = await signUpWithSupabase(
        email.trim(),
        password,
        fullName.trim(),
        departmentId,
        title.trim() || "Team Member"
      );
      if (res.error) {
        setErrorMsg(res.error);
      } else if (res.needsEmailConfirm) {
        setInfoMsg(
          "สมัครสมาชิกสำเร็จ! กรุณาเช็กอีเมลเพื่อกดลิงก์ยืนยันบัญชี (หรือปิด Confirm Email ใน Supabase Dashboard → Authentication → Providers → Email) แล้วกลับมาเข้าสู่ระบบครับ"
        );
        setMode("signin");
      }
    }

    setSubmitting(false);
  };

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      {/* Left Brand Showcase */}
      <div className="hidden w-1/2 flex-col justify-between bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#2563EB] p-12 text-white lg:flex">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 text-lg font-extrabold backdrop-blur-md">
              W
            </div>
            <div>
              <p className="text-lg font-extrabold tracking-tight">WORKSPACE</p>
              <p className="text-xs font-semibold uppercase tracking-widest text-blue-200">
                Centralized Organization Platform
              </p>
            </div>
          </div>

          <h1 className="mt-12 text-4xl font-extrabold leading-tight">
            One Team. One Workspace.
            <br />
            Everything Connected.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-blue-100">
            ระบบศูนย์กลางบริหารจัดการงาน การสื่อสาร คลังไฟล์ และประวัติการทำงานขององค์กร
            เชื่อมต่อข้อมูลจริงแบบ Real-time บน Supabase PostgreSQL
          </p>

          <div className="mt-10 space-y-4">
            {[
              "แสดงข้อมูลงานจริงตามผู้ใช้งานที่เข้าสู่ระบบ ไม่มีข้อมูลจำลองปะปน",
              "แบ่งพื้นที่ทำงานแยกแผนก พร้อมสั่งงานและตรวจแก้ (Revision Checklist) ข้ามแผนก",
              "ห้องแชทถาวร + แปลงข้อความเป็นงาน (Create Task from Message)",
              "จัดเก็บเอกสารเป็นเวอร์ชัน V1 / V2 พร้อม Global Search ค้นหาทั้งระบบ",
            ].map((item, idx) => (
              <div key={idx} className="flex items-start gap-3 text-sm text-blue-50">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
          <Database className="h-5 w-5 shrink-0 text-emerald-300" />
          <div className="text-xs">
            <p className="font-bold">Connected to Supabase Project</p>
            <p className="text-blue-100">
              https://wfaxkftytkxzxikactzf.supabase.co · Row Level Security Enabled
            </p>
          </div>
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl">
          <div className="mb-6 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1E3A8A] text-sm font-extrabold text-white">
              W
            </div>
            <div>
              <p className="text-sm font-extrabold text-slate-900">WORKSPACE</p>
              <p className="text-[10px] font-semibold uppercase text-slate-400">
                Supabase Live Auth
              </p>
            </div>
          </div>

          <div className="mb-6 flex rounded-2xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setErrorMsg(null);
              }}
              className={`flex-1 rounded-xl py-2.5 text-xs font-bold transition ${
                mode === "signin"
                  ? "bg-white text-[#1E3A8A] shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              เข้าสู่ระบบ (Sign In)
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setErrorMsg(null);
              }}
              className={`flex-1 rounded-xl py-2.5 text-xs font-bold transition ${
                mode === "signup"
                  ? "bg-white text-[#1E3A8A] shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              สมัครสมาชิก (Register)
            </button>
          </div>

          <h2 className="text-xl font-extrabold text-slate-900">
            {mode === "signin"
              ? "ยินดีต้อนรับเข้าสู่ WORKSPACE"
              : "สร้างบัญชีสมาชิกองค์กร"}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {mode === "signin"
              ? "เข้าสู่ระบบด้วยอีเมลและรหัสผ่าน Supabase เพื่อดูงานจริงของคุณ"
              : "ผู้สมัครคนแรกของระบบจะได้รับสิทธิ์ Admin อัตโนมัติ"}
          </p>

          {errorMsg && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
              {infoMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === "signup" && (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    ชื่อ-นามสกุล *
                  </label>
                  <div className="relative">
                    <UserIcon className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="เช่น ภูมิ วสิษฐ์พล"
                      className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3.5 text-xs outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                      แผนก
                    </label>
                    <div className="relative">
                      <Building2 className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <select
                        value={departmentId}
                        onChange={(e) => setDepartmentId(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-600"
                      >
                        {departments.length > 0 ? (
                          departments.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))
                        ) : (
                          <option value="dept-ops">Operations</option>
                        )}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                      ตำแหน่ง
                    </label>
                    <input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="เช่น Project Lead"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-blue-600"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                อีเมล *
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3.5 text-xs outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                รหัสผ่าน *
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  required
                  minLength={6}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="อย่างน้อย 6 ตัวอักษร"
                  className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3.5 text-xs outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E3A8A] py-3 text-xs font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:opacity-60"
            >
              <span>
                {submitting
                  ? "กำลังดำเนินการ..."
                  : mode === "signin"
                  ? "เข้าสู่ระบบ"
                  : "สมัครสมาชิกและเริ่มใช้งาน"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-4 text-[11px] text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>Authenticated via Supabase Auth · Real PostgreSQL Data</span>
          </div>
        </div>
      </div>
    </div>
  );
}
