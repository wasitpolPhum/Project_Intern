-- ============================================================================
-- WORKSPACE — Base Organization Seed (No fake tasks or demo users)
-- Target Supabase Project: wfaxkftytkxzxikactzf
-- ============================================================================

INSERT INTO public.workspaces (id, name, slug, plan)
VALUES ('ws-main', 'My Organization · Small Team', 'my-organization', 'small-team')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.departments (id, workspace_id, name, short_name, description, color, badge_bg, badge_text, head_id) VALUES
  ('dept-mkt', 'ws-main', 'Marketing', 'MKT', 'การตลาด ประชาสัมพันธ์ แคมเปญ และการสื่อสารแบรนด์', '#2563EB', 'bg-blue-50', 'text-blue-700', NULL),
  ('dept-des', 'ws-main', 'Design', 'DES', 'ออกแบบกราฟิก UI/UX สื่อสิ่งพิมพ์ และ Visual Identity', '#7C3AED', 'bg-violet-50', 'text-violet-700', NULL),
  ('dept-ops', 'ws-main', 'Operations', 'OPS', 'บริหารโครงการ ประสานงาน และจัดกิจกรรมองค์กร', '#059669', 'bg-emerald-50', 'text-emerald-700', NULL),
  ('dept-fin', 'ws-main', 'Finance', 'FIN', 'งบประมาณ จัดซื้อ การเงิน และสรุปบัญชีประจำเดือน', '#D97706', 'bg-amber-50', 'text-amber-700', NULL),
  ('dept-it', 'ws-main', 'IT & Systems', 'IT', 'โครงสร้างระบบ เว็บไซต์ ความปลอดภัย และซัพพอร์ต', '#0891B2', 'bg-cyan-50', 'text-cyan-700', NULL)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.channels (id, workspace_id, name, kind, department_id, task_id, description, unread_count) VALUES
  ('ch-general', 'ws-main', 'general', 'organization', NULL, NULL, 'ห้องสนทนาส่วนกลางของทั้งองค์กร (Permanent Channel)', 0),
  ('ch-mkt', 'ws-main', 'marketing', 'department', 'dept-mkt', NULL, 'ห้องประจำฝ่าย Marketing — แคมเปญและประสานงานสื่อ', 0),
  ('ch-des', 'ws-main', 'design', 'department', 'dept-des', NULL, 'ห้องประจำฝ่าย Design — รีวิวงานออกแบบและไฟล์กราฟิก', 0),
  ('ch-ops', 'ws-main', 'operations', 'department', 'dept-ops', NULL, 'ห้องประจำฝ่าย Operations — กิจกรรมและรายงานประจำเดือน', 0),
  ('ch-fin', 'ws-main', 'finance', 'department', 'dept-fin', NULL, 'ห้องประจำฝ่าย Finance — งบประมาณและการเบิกจ่าย', 0),
  ('ch-it', 'ws-main', 'it-systems', 'department', 'dept-it', NULL, 'ห้องประจำฝ่าย IT & Systems — ระบบและความปลอดภัย', 0)
ON CONFLICT (id) DO NOTHING;
