"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Lock,
  Mail,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { BrandMark } from "@/components/BrandMark";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const {
    authLoading,
    authUserEmail,
    signInWithSupabase,
    signUpWithSupabase,
  } = useWorkspace();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [fullName, setFullName] = useState("");
  const [title, setTitle] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-4">
        <div className="flex flex-col items-center gap-3">
          <BrandMark size={48} className="rounded-2xl shadow-sm" />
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
        "",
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
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 py-8 sm:px-6">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:max-w-lg sm:p-9">
        {/* Brand Header */}
        <div className="mb-6 flex items-center gap-3">
          <BrandMark size={44} className="rounded-2xl shadow-sm" />
          <div>
            <p className="text-lg font-bold tracking-tight text-slate-900">
              WORKSPACE
            </p>
            <p className="text-xs text-slate-500">
              รวมงานมหาลัย งานบริษัท และโปรเจกต์ไว้ในที่เดียว
            </p>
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
            className={`flex-1 rounded-xl py-2.5 text-sm font-semibold transition sm:text-base ${
              mode === "signin"
                ? "bg-white text-[#0B1C36] shadow-sm"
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
            className={`flex-1 rounded-xl py-2.5 text-sm font-semibold transition sm:text-base ${
              mode === "signup"
                ? "bg-white text-[#0B1C36] shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            สมัครสมาชิก
          </button>
        </div>

        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
          {mode === "signin" ? "เข้าสู่ระบบ WORKSPACE" : "สร้างบัญชีผู้ใช้งาน"}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          {mode === "signin"
            ? "กรอกอีเมลและรหัสผ่านเพื่อเข้าสู่พื้นที่ทำงานของคุณได้ทันที"
            : "สมัครสมาชิกเพื่อเริ่มจัดการงานส่วนตัวหรือสร้างกลุ่มร่วมกับทีม"}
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
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                  ชื่อ-นามสกุล *
                </label>
                <div className="relative">
                  <UserIcon className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="ระบุชื่อของคุณ"
                    className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-base text-slate-900 outline-none focus:border-[#109B68] focus:ring-2 focus:ring-emerald-100"
                  />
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
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-base text-slate-900 outline-none focus:border-[#109B68]"
                />
              </div>
            </div>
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
                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-base text-slate-900 outline-none focus:border-[#109B68] focus:ring-2 focus:ring-emerald-100"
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
                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-base text-slate-900 outline-none focus:border-[#109B68] focus:ring-2 focus:ring-emerald-100"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B1C36] py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-[#13294B] disabled:opacity-60"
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

        <div className="mt-6 flex flex-col items-center gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>เข้าสู่ระบบอย่างปลอดภัยผ่าน Supabase Auth</span>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-slate-500 transition hover:text-[#109B68]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>กลับหน้าแนะนำ WORKSPACE</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
