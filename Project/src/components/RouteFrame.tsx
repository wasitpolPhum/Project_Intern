"use client";

import React from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { AuthGate } from "@/components/AuthGate";
import { AppShell } from "@/components/AppShell";
import { useWorkspace } from "@/context/WorkspaceContext";

const RibbonHero = dynamic(
  () => import("@/components/intro/RibbonHero").then((m) => m.RibbonHero),
  {
    ssr: false,
    loading: () => <div className="min-h-screen bg-[#0a0a0b]" />,
  }
);

// Public routes render without the login gate and app chrome.
const PUBLIC_ROUTES = ["/intro"];

export function RouteFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const { authLoading, authUserEmail } = useWorkspace();
  const isPublic = PUBLIC_ROUTES.some(
    (r) => pathname === r || pathname.startsWith(r + "/")
  );

  if (isPublic) return <>{children}</>;

  if (pathname === "/login") {
    return <AuthGate>{children}</AuthGate>;
  }

  if (pathname === "/" && !authLoading && !authUserEmail) {
    return <RibbonHero />;
  }

  return (
    <AuthGate>
      <AppShell>{children}</AppShell>
    </AuthGate>
  );
}
