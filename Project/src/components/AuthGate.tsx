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
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1E3A8A] text-xl font-bold text-white shadow-sm">
            W
          </div>
          <p className="text-base font-semibold text-slate-700">
            กำลังเชื่อมต่อ WORKSPACE...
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
          "สมัครสมาชิกสำเร็จ กรุณาตรวจสอบอีเมลเพื่อยืนยันบัญชี หรือปิด Confirm Email ในหน้าตั้งค่า Supabase Authentication แล้วกลับมาเข้าสู่ระบบ"
        );
        setMode("signin");
      }
    }

    setSubmitting(false);
  };

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      {/* Left Brand Panel */}
      <div className="hidden w-[44%] flex-col justify-between bg-[#0F172A] p-10 text-white lg:flex xl:p-12">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#2563EB] text-xl font-bold text-white">
              W
            </div>
            <div>
              <p className="text-xl font-bold tracking-tight">WORKSPACE</p>
              <p className="text-sm text-slate-400">
                Centralized Organization Platform
              </p>
            </div>
          </div>

          <h1 className="mt-10 text-3xl font-bold leading-snug text-white xl:text-4xl">
            รวมงานมหาลัย งานบริษัท
            <br />
            และทุกโปรเจกต์ไว้ในที่เดียว
          </h1>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-slate-300">
            ปรับแต่งกลุ่มงานและหมวดหมู่ได้เองอย่างอิสระ ไม่ว่าจะเป็นงานเรียน งานกลุ่ม งานบริษัท หรืองานส่วนตัว ติดตามความคืบหน้าและค้นหาไฟล์ได้ตลอดเวลา
          </p>

          <div className="mt-8 space-y-4">
            {[
              "กำหนดกลุ่มงานเองได้อิสระ ครอบคลุมทั้งงานเรียนและงานบริษัท",
              "แสดงงานและสถานะจริงตามผู้ใช้งานที่เข้าสู่ระบบ",
              "ห้องแชทแยกตามกลุ่มพร้อมแปลงข้อความเป็นงานได้ทันที",
              "จัดเก็บเอกสารเป็นเวอร์ชันและค้นหาทั้งระบบจากช่องเดียว",
            ].map((item, idx) => (
              <div key={idx} className="flex items-start gap-3 text-base text-slate-200">
                <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-emerald-400" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
          <Database className="h-5 w-5 shrink-0 text-emerald-400" />
          <div className="text-sm leading-relaxed">
            <p className="font-semibold text-white">Supabase Cloud Database</p>
            <p className="text-slate-400">
              เชื่อมต่อข้อมูลจริงแบบ Real-time พร้อมระบบสิทธิ์ผู้ใช้งาน
            </p>
          </div>
        </div>
      </div>

      {/* Right Auth Card */}
      <div className="flex flex-1 items-center justify-center p-5 sm:p-8">
        <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-7 shadow-soft sm:p-9">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1E3A8A] text-base font-bold text-white">
              W
            </div>
            <div>
              <p className="text-lg font-bold text-slate-900">WORKSPACE</p>
              <p className="text-xs text-slate-500">Organization Platform</p>
            </div>
          </div>

          {/* Mode Toggle */}
          <div className="mb-6 flex rounded-2xl bg-slate-100 p-1.5">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setErrorMsg(null);
              }}
              className={`flex-1 rounded-xl py-2.5 text-base font-semibold transition ${
                mode === "signin"
                  ? "bg-white text-[#1E3A8A] shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              เข้าสู่ระบบ
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setErrorMsg(null);
              }}
              className={`flex-1 rounded-xl py-2.5 text-base font-semibold transition ${
                mode === "signup"
                  ? "bg-white text-[#1E3A8A] shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              สมัครสมาชิก
            </button>
          </div>

          <h2 className="text-2xl font-bold text-slate-900">
            {mode === "signin" ? "เข้าสู่ระบบ WORKSPACE" : "สร้างบัญชีผู้ใช้งาน"}
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            {mode === "signin"
              ? "กรอกอีเมลและรหัสผ่านเพื่อเข้าถึงพื้นที่ทำงานของคุณ"
              : "ผู้สมัครคนแรกขององค์กรจะได้รับสิทธิ์ Admin อัตโนมัติ"}
          </p>

          {errorMsg && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
              {infoMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === "signup" && (
              <>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                    ชื่อ-นามสกุล
                  </label>
                  <div className="relative">
                    <UserIcon className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                    <input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="ระบุชื่อของคุณ"
                      className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-base text-slate-900 outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                      กลุ่มงานหลัก
                    </label>
                    <div className="relative">
                      <Building2 className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                      <select
                        value={departmentId}
                        onChange={(e) => setDepartmentId(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-base font-medium text-slate-800 outline-none focus:border-[#1E3A8A]"
                      >
                        {departments.length > 0 ? (
                          departments.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))
                        ) : (
                          <option value="dept-uni">งานมหาวิทยาลัย</option>
                        )}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                      บทบาท / สถานะ
                    </label>
                    <input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="เช่น นักศึกษา, Intern"
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 text-base text-slate-900 outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                อีเมล
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-base text-slate-900 outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                รหัสผ่าน
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  required
                  minLength={6}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="อย่างน้อย 6 ตัวอักษร"
                  className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-base text-slate-900 outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E3A8A] py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-blue-800 disabled:opacity-60"
            >
              <span>
                {submitting
                  ? "กำลังดำเนินการ..."
                  : mode === "signin"
                  ? "เข้าสู่ระบบ"
                  : "สมัครสมาชิกและเข้าใช้งาน"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 flex items-center justify-center gap-2 border-t border-slate-100 pt-4 text-sm text-slate-500">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>เข้าสู่ระบบอย่างปลอดภัยผ่าน Supabase Auth</span>
          </div>
        </div>
      </div>
    </div>
  );
}
