-- ============================================================================
-- WORKSPACE — Seed Data for Project wfaxkftytkxzxikactzf
-- Run this AFTER supabase/schema.sql in Supabase SQL Editor
-- ============================================================================

INSERT INTO public.workspaces (id, name, slug, plan)
VALUES ('ws-main', 'My Organization · Small Team', 'my-organization', 'small-team')
ON CONFLICT (id) DO NOTHING;

-- Profiles
INSERT INTO public.profiles (id, name, email, role, primary_department_id, title, initials, avatar_color, is_online) VALUES
  ('u-phum', 'Phum', 'phum@workspace.org', 'Admin', 'dept-mkt', 'Workspace Admin & Marketing Lead', 'PH', '#1E3A8A', true),
  ('u-nadia', 'Nadia', 'nadia@workspace.org', 'Department Head', 'dept-des', 'Design Lead', 'ND', '#6D28D9', true),
  ('u-tawan', 'Tawan', 'tawan@workspace.org', 'Department Head', 'dept-ops', 'Operations Head', 'TW', '#047857', true),
  ('u-ploy', 'Ploy', 'ploy@workspace.org', 'Manager', 'dept-fin', 'Finance Manager', 'PL', '#B45309', false),
  ('u-khao', 'Khao', 'khao@workspace.org', 'Manager', 'dept-it', 'IT & Systems Lead', 'KH', '#0E7490', true),
  ('u-mali', 'Mali', 'mali@workspace.org', 'Member', 'dept-des', 'Graphic Designer', 'ML', '#DB2777', true),
  ('u-ton', 'Ton', 'ton@workspace.org', 'Member', 'dept-mkt', 'Content & Social Specialist', 'TN', '#2563EB', true),
  ('u-newbie', 'Beam (New Member)', 'beam@workspace.org', 'Member', 'dept-des', 'Junior Designer (เพิ่งเข้าร่วมทีม)', 'BM', '#4F46E5', true)
ON CONFLICT (id) DO NOTHING;

-- Departments
INSERT INTO public.departments (id, workspace_id, name, short_name, description, color, badge_bg, badge_text, head_id) VALUES
  ('dept-mkt', 'ws-main', 'Marketing', 'MKT', 'การตลาด ประชาสัมพันธ์ แคมเปญ และการสื่อสารแบรนด์', '#2563EB', 'bg-blue-50', 'text-blue-700', 'u-phum'),
  ('dept-des', 'ws-main', 'Design', 'DES', 'ออกแบบกราฟิก UI/UX สื่อสิ่งพิมพ์ และ Visual Identity', '#7C3AED', 'bg-violet-50', 'text-violet-700', 'u-nadia'),
  ('dept-ops', 'ws-main', 'Operations', 'OPS', 'บริหารโครงการ ประสานงาน และจัดกิจกรรมองค์กร', '#059669', 'bg-emerald-50', 'text-emerald-700', 'u-tawan'),
  ('dept-fin', 'ws-main', 'Finance', 'FIN', 'งบประมาณ จัดซื้อ การเงิน และสรุปบัญชีประจำเดือน', '#D97706', 'bg-amber-50', 'text-amber-700', 'u-ploy'),
  ('dept-it', 'ws-main', 'IT & Systems', 'IT', 'โครงสร้างระบบ เว็บไซต์ ความปลอดภัย และซัพพอร์ต', '#0891B2', 'bg-cyan-50', 'text-cyan-700', 'u-khao')
ON CONFLICT (id) DO NOTHING;

-- Department Members
INSERT INTO public.department_members (department_id, user_id, is_primary) VALUES
  ('dept-mkt', 'u-phum', true), ('dept-ops', 'u-phum', false),
  ('dept-des', 'u-nadia', true), ('dept-mkt', 'u-nadia', false),
  ('dept-ops', 'u-tawan', true),
  ('dept-fin', 'u-ploy', true),
  ('dept-it', 'u-khao', true),
  ('dept-des', 'u-mali', true),
  ('dept-mkt', 'u-ton', true),
  ('dept-des', 'u-newbie', true), ('dept-ops', 'u-newbie', false)
ON CONFLICT (department_id, user_id) DO NOTHING;

-- Tasks
INSERT INTO public.tasks (id, code, workspace_id, department_id, project_name, title, description, priority, status, start_date, due_date, created_by_id, source_message_id, source_channel_name, is_my_day, attachment_count, link_count) VALUES
  ('task-1', 'TASK-101', 'ws-main', 'dept-des', 'Annual Townhall 2026', 'ออกแบบโปสเตอร์กิจกรรมส่งท้ายปี', 'ฝ่าย Marketing ขอให้ฝ่าย Design จัดทำโปสเตอร์ประชาสัมพันธ์กิจกรรม Annual Townhall & Networking โดยเน้นโทน Navy / White และใส่ QR Code ลงทะเบียน', 'High', 'Revision Required', '2026-12-10', '2026-12-16', 'u-phum', 'msg-mkt-2', '#marketing', true, 2, 1),
  ('task-2', 'TASK-102', 'ws-main', 'dept-mkt', 'Q4 Brand Campaign', 'จัดทำโปรเจกต์ประชาสัมพันธ์ไตรมาส 4', 'วางแผนแคมเปญสื่อสารองค์กรและประสานงานระหว่าง Marketing, Design และ Operations', 'High', 'In Progress', '2026-12-05', '2026-12-18', 'u-phum', NULL, NULL, true, 3, 2),
  ('task-3', 'TASK-103', 'ws-main', 'dept-ops', 'Monthly Executive Report', 'จัดทำรายงานสรุปผลดำเนินงานประจำเดือน', 'รวบรวม KPI และสถานะโครงการของทุกแผนกเพื่อนำเสนอผู้บริหารประจำเดือนธันวาคม', 'Medium', 'Pending Review', '2026-12-08', '2026-12-15', 'u-tawan', NULL, NULL, true, 1, 1),
  ('task-4', 'TASK-104', 'ws-main', 'dept-fin', 'Annual Townhall 2026', 'สรุปงบประมาณกิจกรรม Annual Townhall', 'ตรวจสอบใบเสนอราคาสถานที่ อาหาร และอุปกรณ์ พร้อมจัดทำสรุปเบิกจ่าย', 'High', 'In Progress', '2026-12-09', '2026-12-15', 'u-tawan', NULL, NULL, false, 2, 0),
  ('task-5', 'TASK-105', 'ws-main', 'dept-it', 'Workspace Security Q4', 'อัปเดตสิทธิ์การเข้าถึงระบบและ Backup ข้อมูล', 'ตั้งค่า Role & Permission สำหรับพนักงานใหม่ และตรวจสอบระบบสำรองฐานข้อมูลรายสัปดาห์', 'Medium', 'To Do', '2026-12-14', '2026-12-20', 'u-phum', NULL, NULL, false, 0, 1),
  ('task-6', 'TASK-106', 'ws-main', 'dept-ops', 'Team Onboarding 2026', 'จัดทำคู่มือ Onboarding สำหรับสมาชิกใหม่', 'รวบรวมขั้นตอนการใช้งาน WORKSPACE แนวทางส่งงาน และลิงก์ไฟล์สำคัญไว้ใน Knowledge Base', 'Low', 'Completed', '2026-12-01', '2026-12-10', 'u-phum', NULL, NULL, false, 1, 2)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.task_assignees (task_id, user_id) VALUES
  ('task-1', 'u-nadia'), ('task-1', 'u-mali'),
  ('task-2', 'u-phum'), ('task-2', 'u-ton'),
  ('task-3', 'u-tawan'), ('task-3', 'u-phum'),
  ('task-4', 'u-ploy'),
  ('task-5', 'u-khao'),
  ('task-6', 'u-tawan'), ('task-6', 'u-newbie')
ON CONFLICT (task_id, user_id) DO NOTHING;

INSERT INTO public.task_subtasks (id, task_id, title, done, sort_order) VALUES
  ('st-1', 'task-1', 'วาง Concept และ Moodboard', true, 1),
  ('st-2', 'task-1', 'ออกแบบ Layout หลักและ Typography', true, 2),
  ('st-3', 'task-1', 'ใส่รายละเอียดวัน เวลา สถานที่ และ QR Code', true, 3),
  ('st-4', 'task-1', 'ปรับแก้ไขตาม Feedback รอบที่ 1', false, 4),
  ('st-5', 'task-1', 'Export ไฟล์สำหรับพิมพ์และ Social Media', false, 5),
  ('st-21', 'task-2', 'วางแผนและกำหนดรายละเอียดงาน', true, 1),
  ('st-22', 'task-2', 'รวบรวมข้อมูลและเนื้อหา', true, 2),
  ('st-23', 'task-2', 'ออกแบบผลงานร่วมกับฝ่าย Design', false, 3),
  ('st-31', 'task-3', 'เก็บข้อมูลจากฝ่าย Marketing & Design', true, 1),
  ('st-32', 'task-3', 'สรุปตัวชี้วัดและปัญหาที่พบ', true, 2),
  ('st-33', 'task-3', 'จัดทำสไลด์นำเสนอ PDF', true, 3),
  ('st-34', 'task-3', 'ส่งตรวจความถูกต้อง', true, 4)
ON CONFLICT (id) DO NOTHING;

-- Submissions & Revision Checklist
INSERT INTO public.submissions (id, task_id, version, submitted_by_id, submitted_at_label, file_name, notes, status, reviewer_id, review_comment, reviewed_at_label) VALUES
  ('sub-1', 'task-1', 1, 'u-mali', '12 ธ.ค. 2026 · 16:35', 'Townhall_Poster_Draft_V1.pdf', 'ส่งแบบร่างแรกโทน Navy-Gold พร้อมพื้นที่วาง QR Code ด้านล่างขวา', 'Revision Required', 'u-phum', 'ภาพรวมสวยมากครับ ขอปรับ 3 จุดเพื่อให้คนอ่านจากโปสเตอร์ได้ชัดเจนขึ้น', '13 ธ.ค. 2026 · 09:30'),
  ('sub-3', 'task-3', 1, 'u-tawan', '14 ธ.ค. 2026 · 10:00', 'Monthly_Operations_Report_Dec2026.pdf', 'ครบถ้วนทุกแผนก พร้อมกราฟเปรียบเทียบเดือนพฤศจิกายน', 'Pending Review', NULL, NULL, NULL)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.revision_items (id, submission_id, label, resolved) VALUES
  ('rev-1', 'sub-1', 'เพิ่มวันและสถานที่จัดงานให้ตัวใหญ่ขึ้น', true),
  ('rev-2', 'sub-1', 'เปลี่ยนขนาดหัวข้อหลักให้ใหญ่ขึ้น 20%', false),
  ('rev-3', 'sub-1', 'ปรับสีพื้นหลังโซนรายละเอียดให้อ่านง่ายขึ้น', false)
ON CONFLICT (id) DO NOTHING;

-- Channels & Messages
INSERT INTO public.channels (id, workspace_id, name, kind, department_id, task_id, description, unread_count) VALUES
  ('ch-general', 'ws-main', 'general', 'organization', NULL, NULL, 'ห้องสนทนาส่วนกลางของทั้งองค์กร (Permanent Channel)', 0),
  ('ch-mkt', 'ws-main', 'marketing', 'department', 'dept-mkt', NULL, 'ห้องประจำฝ่าย Marketing — แคมเปญและประสานงานสื่อ', 2),
  ('ch-des', 'ws-main', 'design', 'department', 'dept-des', NULL, 'ห้องประจำฝ่าย Design — รีวิวงานออกแบบและไฟล์กราฟิก', 1),
  ('ch-ops', 'ws-main', 'operations', 'department', 'dept-ops', NULL, 'ห้องประจำฝ่าย Operations — กิจกรรมและรายงานประจำเดือน', 0),
  ('ch-fin', 'ws-main', 'finance', 'department', 'dept-fin', NULL, 'ห้องประจำฝ่าย Finance — งบประมาณและการเบิกจ่าย', 0),
  ('ch-task-1', 'ws-main', 'TASK-101 · ออกแบบโปสเตอร์กิจกรรม', 'task', 'dept-des', 'task-1', 'บทสนทนาที่ผูกกับงาน TASK-101 โดยตรง (ไม่ต้องตั้งกลุ่ม LINE ใหม่)', 0)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.messages (id, channel_id, sender_id, content, timestamp_label, is_pinned, linked_task_id) VALUES
  ('msg-gen-1', 'ch-general', 'u-phum', 'ยินดีต้อนรับ Beam สมาชิกใหม่ฝ่าย Design ครับ! สามารถดูคู่มือการทำงานและประวัติงานย้อนหลังทั้งหมดใน Knowledge Base และ Files ได้เลยนะครับ', '10 ธ.ค. 09:15', true, NULL),
  ('msg-mkt-2', 'ch-mkt', 'u-phum', 'ช่วยออกแบบโปสเตอร์กิจกรรมส่งท้ายปีและส่งภายในวันที่ 16 ธันวาคมด้วยนะ เน้นโทน Navy-White พร้อม QR Code ลงทะเบียน', '10 ธ.ค. 10:05', true, 'task-1'),
  ('msg-task-1', 'ch-task-1', 'u-phum', 'ข้อความต้นทางเชื่อมจากห้อง #marketing เรียบร้อยครับ รบกวนอัปโหลด V2 ในแท็บ Submission ของงานนี้ได้เลย', '13 ธ.ค. 09:35', false, NULL)
ON CONFLICT (id) DO NOTHING;

-- Announcements
INSERT INTO public.announcements (id, workspace_id, category, title, content, author_id, created_at_label, is_pinned, reactions) VALUES
  ('ann-1', 'ws-main', 'General', 'แจ้งกำหนดส่งงานและประชุมใหญ่ Annual Townhall 2026', 'ทุกแผนกกรุณาอัปเดตสถานะงานประจำเดือนธันวาคมและส่งไฟล์ฉบับสมบูรณ์ภายในวันที่ 16 ธ.ค. เวลา 17:00 น.', 'u-phum', 'วันนี้ · 09:00', true, 12),
  ('ann-2', 'ws-main', 'SOP Updates', 'ปรับปรุงมาตรฐานการส่งงานและตรวจแก้ (Revision Workflow)', 'ตั้งแต่เดือนนี้เป็นต้นไป การส่งงานทุกชิ้นให้แนบไฟล์ผ่านแท็บ Submission ในงานนั้นโดยตรง เพื่อให้ระบบเก็บประวัติเวอร์ชัน V1/V2 ครบถ้วน', 'u-tawan', '12 ธ.ค. 2026 · 14:30', true, 9)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.announcement_reads (announcement_id, user_id) VALUES
  ('ann-1', 'u-phum'), ('ann-1', 'u-nadia'), ('ann-1', 'u-tawan'),
  ('ann-2', 'u-phum'), ('ann-2', 'u-nadia')
ON CONFLICT (announcement_id, user_id) DO NOTHING;

-- Files
INSERT INTO public.files (id, workspace_id, name, folder, file_type, size_label, department_id, task_id, uploaded_by_id, uploaded_at_label, current_version, description) VALUES
  ('file-1', 'ws-main', 'Townhall_Poster_Draft.pdf', '03. Design', 'pdf', '3.4 MB', 'dept-des', 'task-1', 'u-mali', '12 ธ.ค. 2026', 1, 'โปสเตอร์ประชาสัมพันธ์กิจกรรมส่งท้ายปี Annual Townhall'),
  ('file-2', 'ws-main', 'Brand_Guidelines_2026.pdf', '03. Design', 'pdf', '4.8 MB', 'dept-des', NULL, 'u-nadia', '11 ธ.ค. 2026', 2, 'คู่มือชุดสี ฟอนต์ และโลโก้มาตรฐานขององค์กร')
ON CONFLICT (id) DO NOTHING;

-- Calendar Events
INSERT INTO public.calendar_events (id, workspace_id, title, event_date, event_time, event_type, department_id, task_id) VALUES
  ('ev-1', 'ws-main', 'Deadline: รายงานประจำเดือน (TASK-103)', '2026-12-15', '17:00', 'deadline', 'dept-ops', 'task-3'),
  ('ev-3', 'ws-main', 'Deadline: โปสเตอร์กิจกรรม V2 (TASK-101)', '2026-12-16', '16:00', 'deadline', 'dept-des', 'task-1'),
  ('ev-5', 'ws-main', 'Annual Townhall & Networking 2026', '2026-12-18', '14:00', 'event', 'dept-mkt', NULL)
ON CONFLICT (id) DO NOTHING;
