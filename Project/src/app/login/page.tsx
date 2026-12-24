"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useWorkspace } from "@/context/WorkspaceContext";
import { BrandMark } from "@/components/BrandMark";

export default function LoginPage() {
  const router = useRouter();
  const { authLoading, authUserEmail } = useWorkspace();

  useEffect(() => {
    if (!authLoading && authUserEmail) {
      router.replace("/dashboard");
    }
  }, [authLoading, authUserEmail, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-4">
      <div className="flex flex-col items-center gap-3">
        <BrandMark size={48} className="rounded-2xl shadow-sm" />
        <p className="text-base font-semibold text-slate-700">
          กำลังเข้าสู่พื้นที่ทำงาน...
        </p>
      </div>
    </div>
  );
}
