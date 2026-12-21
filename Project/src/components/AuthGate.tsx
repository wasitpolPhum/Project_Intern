"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  FolderPlus,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Plus,
  ShieldCheck,
  User as UserIcon,
  Users,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";

const CATEGORY_PRESETS = [
  "งานมหาวิทยาลัย",
  "งานบริษัท / ฝึกงาน",
  "โปรเจกต์ทีม / กิจกรรม",
  "ส่วนตัว / ทั่วไป",
];

const COLOR_PRESETS = [
  "#2563EB",
  "#4F46E5",
  "#7C3AED",
  "#059669",
  "#0F766E",
  "#D97706",
  "#DC2626",
  "#0891B2",
];

export function AuthGate({ children }: { children: React.ReactNode }) {
  const {
    authLoading,
    isHydrated,
    authUserEmail,
    currentUser,
    departments,
    signInWithSupabase,
    signUpWithSupabase,
    signOutSupabase,
    addDepartment,
    joinDepartmentByCode,
  } = useWorkspace();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [fullName, setFullName] = useState("");
  const [title, setTitle] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Onboarding Group Gate state (for logged-in users with 0 groups)
  const [groupTab, setGroupTab] = useState<"create" | "join">("create");
  const [groupName, setGroupName] = useState("");
  const [groupShort, setGroupShort] = useState("");
  const [groupDesc, setGroupDesc] = useState("");
  const [groupCategory, setGroupCategory] = useState("งานมหาวิทยาลัย");
  const [groupColor, setGroupColor] = useState("#2563EB");
  const [joinCode, setJoinCode] = useState("");
  const [joinBusy, setJoinBusy] = useState(false);
  const [joinMessage, setJoinMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  if (authLoading || (Boolean(authUserEmail) && !isHydrated)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-4">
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

  // Logged-in user with 0 groups -> MUST create or join a group first
  if (authUserEmail && departments.length === 0) {
    const handleCreateFirstGroup = (e: React.FormEvent) => {
      e.preventDefault();
      if (!groupName.trim()) return;
      addDepartment(
        groupName.trim(),
        groupShort.trim(),
        groupDesc.trim(),
        currentUser.id,
        groupCategory,
        groupColor,
        [currentUser.id]
      );
      setGroupName("");
      setGroupShort("");
      setGroupDesc("");
    };

    const handleJoinGroup = async (e: React.FormEvent) => {
      e.preventDefault();
      setJoinBusy(true);
      setJoinMessage(null);
      const res = await joinDepartmentByCode(joinCode);
      setJoinMessage({ ok: res.ok, text: res.message });
      setJoinBusy(false);
    };

    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 py-8 sm:px-6">
        <div className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-9">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#1E3A8A] text-lg font-bold text-white shadow-sm">
                W
              </div>
              <div>
                <p className="text-lg font-bold tracking-tight text-slate-900">
                  ยินดีต้อนรับคุณ {currentUser.name}
                </p>
                <p className="text-xs text-slate-500">{authUserEmail}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void signOutSupabase()}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>ออกจากระบบ</span>
            </button>
          </div>

          <div className="mt-5 rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
            <h1 className="text-base font-bold text-slate-900 sm:text-lg">
              สร้างกลุ่มงานของคุณ หรือเข้าร่วมกลุ่มทีม
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
              ข้อมูลใน WORKSPACE แยกเป็นของแต่ละคนและแต่ละกลุ่มอย่างชัดเจน (ไม่ปะปนกัน)
              คุณต้องสร้างกลุ่มเองหรือกรอกรหัสเข้าร่วมกลุ่มก่อนเริ่มใช้งาน
            </p>
          </div>

          {/* Toggle Create vs Join */}
          <div className="mt-5 flex rounded-2xl bg-slate-100 p-1.5">
            <button
              type="button"
              onClick={() => {
                setGroupTab("create");
                setJoinMessage(null);
              }}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition ${
                groupTab === "create"
                  ? "bg-white text-[#1E3A8A] shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <FolderPlus className="h-4 w-4" />
              <span>สร้างกลุ่มใหม่เอง</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setGroupTab("join");
                setJoinMessage(null);
              }}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition ${
                groupTab === "join"
                  ? "bg-white text-emerald-700 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <KeyRound className="h-4 w-4" />
              <span>เข้าร่วมด้วยรหัสกลุ่ม</span>
            </button>
          </div>

          {groupTab === "create" ? (
            <form onSubmit={handleCreateFirstGroup} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                  หมวดหมู่กลุ่มงาน
                </label>
                <div className="flex flex-wrap gap-2">
                  {CATEGORY_PRESETS.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setGroupCategory(cat)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                        groupCategory === cat
                          ? "border-[#1E3A8A] bg-blue-50 text-[#1E3A8A]"
                          : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-white"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                    ชื่อกลุ่มงาน / ทีม / โปรเจกต์ *
                  </label>
                  <input
                    required
                    autoFocus
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    placeholder="เช่น โปรเจกต์จบปี 4, ทีมการตลาด, งานส่วนตัว"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                    ตัวย่อ (ไม่บังคับ)
                  </label>
                  <input
                    maxLength={5}
                    value={groupShort}
                    onChange={(e) => setGroupShort(e.target.value)}
                    placeholder="เช่น PROJ"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm uppercase text-slate-900 outline-none focus:border-[#1E3A8A]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                  รายละเอียดสั้นๆ (ไม่บังคับ)
                </label>
                <input
                  value={groupDesc}
                  onChange={(e) => setGroupDesc(e.target.value)}
                  placeholder="ระบุเป้าหมายของกลุ่มนี้ หรือเว้นว่างไว้ได้"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#1E3A8A]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                  สีประจำกลุ่ม
                </label>
                <div className="flex flex-wrap gap-2">
                  {COLOR_PRESETS.map((clr) => (
                    <button
                      key={clr}
                      type="button"
                      onClick={() => setGroupColor(clr)}
                      className={`h-7 w-7 rounded-full border-2 transition ${
                        groupColor === clr
                          ? "scale-110 border-slate-900 shadow-sm"
                          : "border-transparent opacity-75 hover:opacity-100"
                      }`}
                      style={{ backgroundColor: clr }}
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E3A8A] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 sm:text-base"
              >
                <Plus className="h-4 w-4" />
                <span>สร้างกลุ่มและเข้าสู่พื้นที่ทำงาน</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleJoinGroup} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                  รหัสเชิญเข้ากลุ่ม (Invite Code) *
                </label>
                <input
                  required
                  autoFocus
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  placeholder="กรอกรหัส เช่น TEAM-A7K9P"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 font-mono text-base uppercase text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                />
                <p className="mt-1.5 text-xs text-slate-500">
                  ขอรหัสเข้าร่วมกลุ่มจากหัวหน้ากลุ่มหรือเพื่อนในทีม (ดูได้ในหน้า กลุ่มงานและทีม)
                </p>
              </div>

              {joinMessage && (
                <div
                  className={`rounded-xl border px-4 py-2.5 text-xs font-semibold ${
                    joinMessage.ok
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-rose-200 bg-rose-50 text-rose-700"
                  }`}
                >
                  {joinMessage.text}
                </div>
              )}

              <button
                type="submit"
                disabled={joinBusy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60 sm:text-base"
              >
                <Users className="h-4 w-4" />
                <span>{joinBusy ? "กำลังตรวจสอบรหัส..." : "เข้าร่วมกลุ่มและเริ่มใช้งาน"}</span>
              </button>
            </form>
          )}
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
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#1E3A8A] text-lg font-bold text-white shadow-sm">
            W
          </div>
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
            className={`flex-1 rounded-xl py-2.5 text-sm font-semibold transition sm:text-base ${
              mode === "signup"
                ? "bg-white text-[#1E3A8A] shadow-sm"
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
            ? "เข้าสู่ระบบแล้วสร้างกลุ่มงานของตัวเองหรือกรอกรหัสเข้าร่วมกลุ่มทีมได้เลย"
            : "สมัครเสร็จแล้วสามารถสร้างกลุ่มงานของตัวเองหรือกรอกรหัสเข้าร่วมกลุ่มได้ทันที"}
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
                    className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-base text-slate-900 outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-blue-100"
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
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-base text-slate-900 outline-none focus:border-[#1E3A8A]"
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

        <div className="mt-6 flex items-center justify-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <span>เข้าสู่ระบบอย่างปลอดภัยผ่าน Supabase Auth</span>
        </div>
      </div>
    </div>
  );
}
