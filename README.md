# WORKSPACE — Centralized Organization & Task Management Platform

> **One Team. One Workspace. Everything Connected.**  
> แพลตฟอร์มศูนย์กลางบริหารจัดการงาน การสื่อสาร คลังเอกสาร และผู้ช่วย AI สำหรับองค์กรขนาดเล็ก (10–30 คน) ที่มีหลายแผนกทำงานร่วมกัน

## Core Modules

1. **Dashboard & My Tasks (`/`, `/my-tasks`)** — ภาพรวมงานทั้งองค์กร, งานของฉัน, โฟกัสวันนี้ (My Day) พร้อม Checklist ที่คำนวณความคืบหน้าเป็นเปอร์เซ็นต์อัตโนมัติ
2. **Task Board & Submission/Revision (`/tasks`)** — มุมมอง Board (Kanban), List และ Table รองรับ 6 สถานะ (`To Do`, `In Progress`, `Pending Review`, `Revision Required`, `Completed`, `On Hold`), แนบไฟล์ส่งงาน V1/V2, อนุมัติ/ส่งกลับแก้ไขพร้อม Revision Checklist และ Activity Logs
3. **Departments (`/departments`)** — พื้นที่ทำงานแยกแผนก (`Marketing`, `Design`, `Operations`, `Finance`, `IT & Systems`) พร้อมสั่งงานข้ามแผนก
4. **Communication Hub (`/chat`)** — ห้องแชทถาวรระดับองค์กร แผนก Direct Message และ **Task Discussions** ลดปัญหาแชทกลุ่ม LINE ซ้ำซ้อน พร้อมปุ่ม **Create Task from Message**
5. **Announcement Board (`/announcements`)** — บอร์ดประกาศข่าวสาร ปักหมุด และระบบกดรับทราบ (**Read & Acknowledge**)
6. **Central File Library (`/files`)** — คลังเอกสารกลางแยกตามโฟลเดอร์แผนก พร้อมประวัติเวอร์ชัน (`V1`, `V2`, ...) และเชื่อมโยงกับ Task
7. **Shared Calendar (`/calendar`)** — ปฏิทินซิงค์ Deadline ของทุกงานและนัดหมายองค์กร
8. **Knowledge Base & Project Archive (`/knowledge`)** — คลัง SOP, คู่มือสมาชิกใหม่ และประวัติโครงการที่เสร็จสิ้นแล้ว (Project Archive)
9. **Workspace AI Assistant (`/ai`)** — ผู้ช่วย AI ค้นหาและสรุปข้อมูลจากงาน แชท และเอกสารจริง พร้อมขอการยืนยันก่อนสร้างงานใหม่
10. **Reports & Analytics (`/reports`)** — กราฟความคืบหน้ารายเดือน, Workload Overview รายบุคคล และสถิติแยกตามแผนก
11. **Global Search (`Ctrl+K`) & RBAC Settings (`/settings`)** — ค้นหาทั้งระบบจากช่องเดียว พร้อมสลับบทบาททดสอบสิทธิ์ (`Admin`, `Department Head`, `Manager`, `Member`, `Viewer`)

## Tech Stack

- **Framework**: Next.js 15 (App Router) + React 19 + TypeScript
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Database Ready**: Supabase PostgreSQL schema (`supabase/schema.sql`) with Row Level Security (RLS) + interactive local persistence mode out of the box

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Supabase Setup (Project `wfaxkftytkxzxikactzf`)

1. Copy `.env.example` to `.env.local` and fill in `NEXT_PUBLIC_SUPABASE_ANON_KEY` from your Supabase Project Settings → API.
2. Open Supabase **SQL Editor** and run `supabase/schema.sql` first.
3. Run `supabase/seed.sql` to populate initial departments, members, tasks, channels, and files.
4. Restart `npm run dev` — the app will automatically sync with Supabase PostgreSQL & Realtime.
