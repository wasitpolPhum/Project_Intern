import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Noto_Sans_Thai } from "next/font/google";
import "./globals.css";
import { WorkspaceProvider } from "@/context/WorkspaceContext";
import { AuthGate } from "@/components/AuthGate";
import { AppShell } from "@/components/AppShell";

const fcMotorway = localFont({
  src: [
    {
      path: "../../public/fonts/FC Motorway Regular.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/FC Motorway Italic.ttf",
      weight: "400",
      style: "italic",
    },
    {
      path: "../../public/fonts/FC Motorway Bold.ttf",
      weight: "700",
      style: "normal",
    },
    {
      path: "../../public/fonts/FC Motorway Bold Italic.ttf",
      weight: "700",
      style: "italic",
    },
  ],
  variable: "--font-motorway",
  display: "swap",
});

const notoThai = Noto_Sans_Thai({
  subsets: ["thai"],
  variable: "--font-thai",
  weight: ["400", "500", "600", "700"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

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
    <html lang="th" className={`${fcMotorway.variable} ${notoThai.variable}`}>
      <body
        style={{
          fontFamily:
            "var(--font-motorway), var(--font-thai), system-ui, sans-serif",
        }}
      >
        <WorkspaceProvider>
          <AuthGate>
            <AppShell>{children}</AppShell>
          </AuthGate>
        </WorkspaceProvider>
      </body>
    </html>
  );
}
