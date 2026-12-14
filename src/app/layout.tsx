import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Noto_Sans_Thai } from "next/font/google";
import "./globals.css";
import { WorkspaceProvider } from "@/context/WorkspaceContext";
import { AppShell } from "@/components/AppShell";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const notoThai = Noto_Sans_Thai({
  subsets: ["thai"],
  variable: "--font-thai",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "WORKSPACE — Centralized Organization & Task Management Platform",
  description:
    "One Team. One Workspace. Everything Connected. ระบบศูนย์กลางการทำงาน การสื่อสาร เอกสาร และผู้ช่วย AI สำหรับองค์กรหลายแผนก",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className={`${jakarta.variable} ${notoThai.variable}`}>
      <body
        style={{
          fontFamily:
            "var(--font-jakarta), var(--font-thai), system-ui, sans-serif",
        }}
      >
        <WorkspaceProvider>
          <AppShell>{children}</AppShell>
        </WorkspaceProvider>
      </body>
    </html>
  );
}
