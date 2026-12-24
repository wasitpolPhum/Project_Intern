"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { AuthGate } from "@/components/AuthGate";
import { AppShell } from "@/components/AppShell";

// Public routes render without the login gate and app chrome.
const PUBLIC_ROUTES = ["/", "/intro"];

export function RouteFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const isPublic = PUBLIC_ROUTES.some((r) =>
    r === "/" ? pathname === "/" : pathname === r || pathname.startsWith(r + "/")
  );

  if (isPublic) return <>{children}</>;

  if (pathname === "/login") {
    return <AuthGate>{children}</AuthGate>;
  }

  return (
    <AuthGate>
      <AppShell>{children}</AppShell>
    </AuthGate>
  );
}
