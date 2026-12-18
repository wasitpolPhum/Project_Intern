-- ============================================================================
-- WORKSPACE — Base Starter Spaces (University, Company, Personal, Custom)
-- Target Supabase Project: wfaxkftytkxzxikactzf
-- ============================================================================

INSERT INTO public.workspaces (id, name, slug, plan)
VALUES ('ws-main', 'All-in-One Workspace', 'my-organization', 'small-team')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.departments (id, workspace_id, name, short_name, description, category, color, badge_bg, badge_text, head_id) VALUES
  ('dept-uni', 'ws-main', 'งานมหาวิทยาลัย', 'UNI', 'งานวิชาเรียน โปรเจกต์กลุ่ม การบ้าน และการนำเสนอ', 'งานมหาวิทยาลัย', '#4F46E5', 'bg-indigo-50', 'text-indigo-700', NULL),
  ('dept-personal', 'ws-main', 'งานทั่วไป / ส่วนตัว', 'GEN', 'งานส่วนตัว เป้าหมาย และงานอิสระที่กำหนดเอง', 'ส่วนตัว / อื่นๆ', '#0F766E', 'bg-teal-50', 'text-teal-700', NULL),
  ('dept-mkt', 'ws-main', 'Marketing', 'MKT', 'การตลาด ประชาสัมพันธ์ แคมเปญ และการสื่อสารแบรนด์', 'งานบริษัท', '#2563EB', 'bg-blue-50', 'text-blue-700', NULL),
  ('dept-des', 'ws-main', 'Design', 'DES', 'ออกแบบกราฟิก UI/UX สื่อสิ่งพิมพ์ และ Visual Identity', 'งานบริษัท', '#7C3AED', 'bg-violet-50', 'text-violet-700', NULL),
  ('dept-ops', 'ws-main', 'Operations', 'OPS', 'บริหารโครงการ ประสานงาน และจัดกิจกรรม', 'งานบริษัท', '#059669', 'bg-emerald-50', 'text-emerald-700', NULL),
  ('dept-fin', 'ws-main', 'Finance', 'FIN', 'งบประมาณ จัดซื้อ การเงิน และสรุปบัญชี', 'งานบริษัท', '#D97706', 'bg-amber-50', 'text-amber-700', NULL),
  ('dept-it', 'ws-main', 'IT & Systems', 'IT', 'โครงสร้างระบบ เว็บไซต์ ความปลอดภัย และซัพพอร์ต', 'งานบริษัท', '#0891B2', 'bg-cyan-50', 'text-cyan-700', NULL)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.channels (id, workspace_id, name, kind, department_id, task_id, description, unread_count) VALUES
  ('ch-general', 'ws-main', 'general', 'organization', NULL, NULL, 'ห้องสนทนาส่วนกลาง (Permanent Channel)', 0),
  ('ch-uni', 'ws-main', 'university', 'department', 'dept-uni', NULL, 'ห้องพูดคุยงานมหาวิทยาลัยและโปรเจกต์กลุ่ม', 0),
  ('ch-personal', 'ws-main', 'general-work', 'department', 'dept-personal', NULL, 'ห้องบันทึกและคุยเรื่องงานทั่วไป', 0),
  ('ch-mkt', 'ws-main', 'marketing', 'department', 'dept-mkt', NULL, 'ห้องพูดคุยกลุ่มงาน Marketing', 0),
  ('ch-des', 'ws-main', 'design', 'department', 'dept-des', NULL, 'ห้องพูดคุยกลุ่มงาน Design', 0),
  ('ch-ops', 'ws-main', 'operations', 'department', 'dept-ops', NULL, 'ห้องพูดคุยกลุ่มงาน Operations', 0),
  ('ch-fin', 'ws-main', 'finance', 'department', 'dept-fin', NULL, 'ห้องพูดคุยกลุ่มงาน Finance', 0),
  ('ch-it', 'ws-main', 'it-systems', 'department', 'dept-it', NULL, 'ห้องพูดคุยกลุ่มงาน IT & Systems', 0)
ON CONFLICT (id) DO NOTHING;
