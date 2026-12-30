-- ============================================================================
-- WORKSPACE — Centralized Organization & Task Management Platform
-- Target Supabase Project: wfaxkftytkxzxikactzf
-- Run this file FIRST in Supabase SQL Editor, then run supabase/seed.sql
-- ============================================================================

-- 1. Workspaces
CREATE TABLE IF NOT EXISTS public.workspaces (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  plan TEXT NOT NULL DEFAULT 'small-team',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Profiles (supports both pre-seeded org profiles and Supabase Auth users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id TEXT PRIMARY KEY,
  auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('Admin', 'Department Head', 'Manager', 'Member', 'Viewer')) DEFAULT 'Member',
  primary_department_id TEXT,
  title TEXT,
  initials TEXT NOT NULL,
  avatar_color TEXT NOT NULL DEFAULT '#1E3A8A',
  is_online BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.workspace_members (
  workspace_id TEXT NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('Admin', 'Department Head', 'Manager', 'Member', 'Viewer')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (workspace_id, user_id)
);

-- 3. Custom Work Groups / Spaces & Members
CREATE TABLE IF NOT EXISTS public.departments (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL DEFAULT 'ws-main' REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'ทั่วไป',
  join_code TEXT UNIQUE,
  color TEXT NOT NULL DEFAULT '#2563EB',
  badge_bg TEXT NOT NULL DEFAULT 'bg-blue-50',
  badge_text TEXT NOT NULL DEFAULT 'text-blue-700',
  head_id TEXT REFERENCES public.profiles(id) ON DELETE SET NULL,
  custom_roles TEXT[] NOT NULL DEFAULT ARRAY['หัวหน้ากลุ่ม', 'ผู้ประสานงาน', 'ผู้รับผิดชอบงาน', 'สมาชิก'],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.department_members (
  department_id TEXT NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  group_role TEXT NOT NULL DEFAULT 'สมาชิก',
  is_primary BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (department_id, user_id)
);

-- 4. Tasks, Subtasks (Checklist), Comments, Submissions & Revision Items
CREATE TABLE IF NOT EXISTS public.tasks (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  workspace_id TEXT NOT NULL DEFAULT 'ws-main' REFERENCES public.workspaces(id) ON DELETE CASCADE,
  department_id TEXT REFERENCES public.departments(id) ON DELETE CASCADE,
  project_name TEXT NOT NULL DEFAULT 'General Operations',
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  priority TEXT NOT NULL CHECK (priority IN ('High', 'Medium', 'Low')) DEFAULT 'Medium',
  status TEXT NOT NULL CHECK (status IN ('To Do', 'In Progress', 'Pending Review', 'Revision Required', 'Blocked', 'Completed', 'On Hold')) DEFAULT 'To Do',
  objective TEXT,
  reviewer_id TEXT REFERENCES public.profiles(id) ON DELETE SET NULL,
  blocked_reason TEXT,
  start_date TEXT NOT NULL,
  due_date TEXT NOT NULL,
  created_by_id TEXT NOT NULL REFERENCES public.profiles(id),
  source_message_id TEXT,
  source_channel_name TEXT,
  is_my_day BOOLEAN NOT NULL DEFAULT FALSE,
  is_recurring BOOLEAN NOT NULL DEFAULT FALSE,
  recurrence_label TEXT,
  attachment_count INT NOT NULL DEFAULT 0,
  link_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.task_assignees (
  task_id TEXT NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  PRIMARY KEY (task_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.task_subtasks (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  done BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.task_comments (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  author_id TEXT NOT NULL REFERENCES public.profiles(id),
  content TEXT NOT NULL,
  created_at_label TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.submissions (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  version INT NOT NULL,
  submitted_by_id TEXT NOT NULL REFERENCES public.profiles(id),
  submitted_at_label TEXT NOT NULL,
  file_name TEXT NOT NULL,
  storage_path TEXT,
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('Pending Review', 'Approved', 'Revision Required')) DEFAULT 'Pending Review',
  reviewer_id TEXT REFERENCES public.profiles(id),
  review_comment TEXT,
  reviewed_at_label TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.revision_items (
  id TEXT PRIMARY KEY,
  submission_id TEXT NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  resolved BOOLEAN NOT NULL DEFAULT FALSE
);

-- 5. Communication Hub (Permanent Org/Dept Channels, DMs, Task Discussions)
CREATE TABLE IF NOT EXISTS public.channels (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL DEFAULT 'ws-main' REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('organization', 'department', 'dm', 'task')),
  department_id TEXT REFERENCES public.departments(id) ON DELETE SET NULL,
  task_id TEXT REFERENCES public.tasks(id) ON DELETE CASCADE,
  description TEXT NOT NULL DEFAULT '',
  unread_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.channel_members (
  channel_id TEXT NOT NULL REFERENCES public.channels(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  PRIMARY KEY (channel_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.messages (
  id TEXT PRIMARY KEY,
  channel_id TEXT NOT NULL REFERENCES public.channels(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES public.profiles(id),
  content TEXT NOT NULL,
  timestamp_label TEXT NOT NULL,
  is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
  is_saved BOOLEAN NOT NULL DEFAULT FALSE,
  reply_to_id TEXT,
  linked_task_id TEXT,
  attachment_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Central File Library & Versions
CREATE TABLE IF NOT EXISTS public.files (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL DEFAULT 'ws-main' REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  folder TEXT NOT NULL,
  file_type TEXT NOT NULL,
  size_label TEXT NOT NULL,
  department_id TEXT REFERENCES public.departments(id) ON DELETE SET NULL,
  task_id TEXT REFERENCES public.tasks(id) ON DELETE SET NULL,
  uploaded_by_id TEXT NOT NULL REFERENCES public.profiles(id),
  uploaded_at_label TEXT NOT NULL,
  current_version INT NOT NULL DEFAULT 1,
  description TEXT NOT NULL DEFAULT '',
  storage_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.file_versions (
  id TEXT PRIMARY KEY,
  file_id TEXT NOT NULL REFERENCES public.files(id) ON DELETE CASCADE,
  version INT NOT NULL,
  uploaded_by_id TEXT NOT NULL REFERENCES public.profiles(id),
  uploaded_at_label TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  size_label TEXT NOT NULL
);

-- 7. Announcements & Read Acknowledgements
CREATE TABLE IF NOT EXISTS public.announcements (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL DEFAULT 'ws-main' REFERENCES public.workspaces(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  author_id TEXT NOT NULL REFERENCES public.profiles(id),
  department_id TEXT REFERENCES public.departments(id) ON DELETE SET NULL,
  created_at_label TEXT NOT NULL,
  is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
  reactions INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.announcement_reads (
  announcement_id TEXT NOT NULL REFERENCES public.announcements(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  acknowledged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (announcement_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.announcement_comments (
  id TEXT PRIMARY KEY,
  announcement_id TEXT NOT NULL REFERENCES public.announcements(id) ON DELETE CASCADE,
  author_id TEXT NOT NULL REFERENCES public.profiles(id),
  content TEXT NOT NULL,
  created_at_label TEXT NOT NULL
);

-- 8. Calendar, Knowledge Base, Project Archives, Notifications & Activity Logs
CREATE TABLE IF NOT EXISTS public.calendar_events (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL DEFAULT 'ws-main' REFERENCES public.workspaces(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  event_date TEXT NOT NULL,
  event_time TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('deadline', 'meeting', 'event')),
  department_id TEXT REFERENCES public.departments(id) ON DELETE SET NULL,
  task_id TEXT REFERENCES public.tasks(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS public.knowledge_documents (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL DEFAULT 'ws-main' REFERENCES public.workspaces(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('SOP', 'FAQ', 'Troubleshooting', 'Onboarding', 'Playbook', 'Policy')),
  department_id TEXT REFERENCES public.departments(id) ON DELETE SET NULL,
  author_id TEXT NOT NULL REFERENCES public.profiles(id),
  owner_id TEXT REFERENCES public.profiles(id) ON DELETE SET NULL,
  approver_id TEXT REFERENCES public.profiles(id) ON DELETE SET NULL,
  review_date TEXT,
  updated_at_label TEXT NOT NULL,
  read_time TEXT NOT NULL,
  summary TEXT NOT NULL,
  sections_json JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS public.decision_logs (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL DEFAULT 'ws-main' REFERENCES public.workspaces(id) ON DELETE CASCADE,
  department_id TEXT REFERENCES public.departments(id) ON DELETE SET NULL,
  task_id TEXT REFERENCES public.tasks(id) ON DELETE SET NULL,
  date TEXT NOT NULL,
  topic TEXT NOT NULL,
  decision TEXT NOT NULL,
  reason TEXT,
  approver_id TEXT REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by_id TEXT REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.handovers (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL DEFAULT 'ws-main' REFERENCES public.workspaces(id) ON DELETE CASCADE,
  department_id TEXT REFERENCES public.departments(id) ON DELETE SET NULL,
  departing_member_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  successor_member_id TEXT REFERENCES public.profiles(id) ON DELETE SET NULL,
  status TEXT NOT NULL CHECK (status IN ('Draft', 'Pending Approval', 'Approved')) DEFAULT 'Draft',
  notes TEXT,
  key_contacts TEXT,
  common_issues TEXT,
  task_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  file_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  checklist JSONB NOT NULL DEFAULT '[]'::jsonb,
  approved_by_id TEXT REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.employee_expertise (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL DEFAULT 'ws-main' REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  topic TEXT NOT NULL,
  level TEXT NOT NULL CHECK (level IN ('Beginner', 'Intermediate', 'Expert')) DEFAULT 'Intermediate',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.task_message_links (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL DEFAULT 'ws-main' REFERENCES public.workspaces(id) ON DELETE CASCADE,
  task_id TEXT NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  message_id TEXT NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  channel_id TEXT REFERENCES public.channels(id) ON DELETE SET NULL,
  created_by_id TEXT REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL DEFAULT 'ws-main' REFERENCES public.workspaces(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  action TEXT NOT NULL,
  actor_id TEXT REFERENCES public.profiles(id) ON DELETE SET NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.project_archives (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL DEFAULT 'ws-main' REFERENCES public.workspaces(id) ON DELETE CASCADE,
  project_name TEXT NOT NULL,
  department_id TEXT REFERENCES public.departments(id) ON DELETE SET NULL,
  start_date TEXT NOT NULL,
  completed_date TEXT NOT NULL,
  lead_id TEXT NOT NULL REFERENCES public.profiles(id),
  member_ids TEXT[] NOT NULL DEFAULT '{}',
  total_tasks INT NOT NULL DEFAULT 0,
  completed_tasks INT NOT NULL DEFAULT 0,
  summary TEXT NOT NULL,
  key_decisions TEXT[] NOT NULL DEFAULT '{}',
  deliverables TEXT[] NOT NULL DEFAULT '{}',
  chat_highlights TEXT[] NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  kind TEXT NOT NULL,
  timestamp_label TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT FALSE,
  href TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.activity_logs (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL DEFAULT 'ws-main' REFERENCES public.workspaces(id) ON DELETE CASCADE,
  task_id TEXT REFERENCES public.tasks(id) ON DELETE CASCADE,
  actor_id TEXT NOT NULL REFERENCES public.profiles(id),
  action TEXT NOT NULL,
  detail TEXT,
  timestamp_label TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast Global Search & filtering
CREATE INDEX IF NOT EXISTS idx_tasks_dept ON public.tasks(department_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON public.tasks(status);
CREATE INDEX IF NOT EXISTS idx_messages_channel ON public.messages(channel_id);
CREATE INDEX IF NOT EXISTS idx_files_dept ON public.files(department_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_task ON public.activity_logs(task_id);

-- Storage Bucket for Workspace Files
INSERT INTO storage.buckets (id, name, public)
VALUES ('workspace-files', 'workspace-files', FALSE)
ON CONFLICT (id) DO NOTHING;

-- Enable Row Level Security (RLS) on all public tables
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.department_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_assignees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_subtasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.revision_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.channel_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.file_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcement_reads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcement_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calendar_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_archives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Enable Row Level Security (RLS) on all public tables and isolate per-user / per-group data
CREATE SCHEMA IF NOT EXISTS private;

CREATE OR REPLACE FUNCTION private.is_dept_member(p_dept_id TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    (SELECT auth.uid()) IS NOT NULL
    AND p_dept_id IS NOT NULL
    AND (
      EXISTS (
        SELECT 1 FROM public.departments d
        WHERE d.id = p_dept_id AND d.head_id = (SELECT auth.uid())::text
      )
      OR EXISTS (
        SELECT 1 FROM public.department_members dm
        WHERE dm.department_id = p_dept_id AND dm.user_id = (SELECT auth.uid())::text
      )
    );
$$;

CREATE OR REPLACE FUNCTION private.shares_dept_with(p_user_id TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    (SELECT auth.uid()) IS NOT NULL
    AND (
      p_user_id = (SELECT auth.uid())::text
      OR EXISTS (
        SELECT 1
        FROM public.department_members dm_self
        JOIN public.department_members dm_other
          ON dm_self.department_id = dm_other.department_id
        WHERE dm_self.user_id = (SELECT auth.uid())::text
          AND dm_other.user_id = p_user_id
      )
    );
$$;

CREATE OR REPLACE FUNCTION public.join_department_by_code(p_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid TEXT := (SELECT auth.uid())::text;
  v_clean TEXT := UPPER(TRIM(COALESCE(p_code, '')));
  v_dept RECORD;
  v_already BOOLEAN;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', FALSE, 'message', 'กรุณาเข้าสู่ระบบก่อนเข้าร่วมกลุ่ม');
  END IF;

  IF v_clean = '' THEN
    RETURN jsonb_build_object('ok', FALSE, 'message', 'กรุณากรอกรหัสเข้าร่วมกลุ่ม');
  END IF;

  SELECT id, name INTO v_dept
  FROM public.departments
  WHERE UPPER(COALESCE(join_code, '')) = v_clean
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', FALSE, 'message', format('ไม่พบกลุ่มที่มีรหัส "%s"', v_clean));
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.department_members
    WHERE department_id = v_dept.id AND user_id = v_uid
  ) INTO v_already;

  INSERT INTO public.department_members (department_id, user_id, is_primary)
  VALUES (v_dept.id, v_uid, FALSE)
  ON CONFLICT (department_id, user_id) DO NOTHING;

  INSERT INTO public.channel_members (channel_id, user_id)
  SELECT c.id, v_uid
  FROM public.channels c
  WHERE c.department_id = v_dept.id AND c.kind = 'department'
  ON CONFLICT (channel_id, user_id) DO NOTHING;

  RETURN jsonb_build_object(
    'ok', TRUE,
    'dept_id', v_dept.id,
    'dept_name', v_dept.name,
    'already', v_already,
    'message', CASE
      WHEN v_already THEN format('คุณอยู่ในกลุ่ม "%s" อยู่แล้ว', v_dept.name)
      ELSE format('เข้าร่วมกลุ่ม "%s" สำเร็จแล้ว', v_dept.name)
    END
  );
END;
$$;

REVOKE ALL ON FUNCTION public.join_department_by_code(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_department_by_code(TEXT) TO authenticated;

-- Workspaces
DROP POLICY IF EXISTS "Allow workspace access" ON public.workspaces;
DROP POLICY IF EXISTS "Workspaces readable by all" ON public.workspaces;
DROP POLICY IF EXISTS "Workspaces writable by authenticated" ON public.workspaces;
CREATE POLICY "Workspaces readable by authenticated" ON public.workspaces
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) IS NOT NULL);

-- Departments (strictly per-creator / per-member)
DROP POLICY IF EXISTS "Allow workspace access" ON public.departments;
DROP POLICY IF EXISTS "Departments readable by all" ON public.departments;
DROP POLICY IF EXISTS "Departments writable by authenticated" ON public.departments;
CREATE POLICY "Departments strict select" ON public.departments
  FOR SELECT TO authenticated
  USING (head_id = (SELECT auth.uid())::text OR private.is_dept_member(id));
CREATE POLICY "Departments strict insert" ON public.departments
  FOR INSERT TO authenticated
  WITH CHECK (head_id = (SELECT auth.uid())::text);
CREATE POLICY "Departments strict update" ON public.departments
  FOR UPDATE TO authenticated
  USING (head_id = (SELECT auth.uid())::text OR private.is_dept_member(id))
  WITH CHECK (head_id IS NOT NULL);
CREATE POLICY "Departments strict delete" ON public.departments
  FOR DELETE TO authenticated
  USING (head_id = (SELECT auth.uid())::text OR private.is_dept_member(id));

-- Auto-create profile when a user signs up (no default group assigned)
CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_name TEXT;
  v_title TEXT;
  v_initials TEXT;
  v_role TEXT;
  v_existing_count INT;
  v_colors TEXT[] := ARRAY['#1E3A8A', '#6D28D9', '#047857', '#B45309', '#0E7490', '#DB2777', '#2563EB'];
  v_color TEXT;
BEGIN
  v_name := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''),
    SPLIT_PART(NEW.email, '@', 1)
  );
  v_title := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data->>'title'), ''),
    'Team Member'
  );
  v_initials := UPPER(LEFT(REGEXP_REPLACE(v_name, '\s+', '', 'g'), 2));
  IF LENGTH(v_initials) < 2 THEN
    v_initials := UPPER(LEFT(SPLIT_PART(NEW.email, '@', 1), 2));
  END IF;

  SELECT COUNT(*) INTO v_existing_count FROM public.profiles;
  IF v_existing_count = 0 THEN
    v_role := 'Admin';
  ELSE
    v_role := 'Member';
  END IF;

  v_color := v_colors[1 + (ABS(HASHTEXT(NEW.id::text)) % ARRAY_LENGTH(v_colors, 1))];

  INSERT INTO public.profiles (
    id, auth_user_id, name, email, role, primary_department_id, title, initials, avatar_color, is_online
  ) VALUES (
    NEW.id::text, NEW.id, v_name, NEW.email, v_role, NULL, v_title, v_initials, v_color, TRUE
  )
  ON CONFLICT (id) DO UPDATE SET
    auth_user_id = EXCLUDED.auth_user_id,
    name = EXCLUDED.name,
    email = EXCLUDED.email;

  INSERT INTO public.workspace_members (workspace_id, user_id, role)
  VALUES ('ws-main', NEW.id::text, v_role)
  ON CONFLICT (workspace_id, user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION private.handle_new_user();

-- Enable Realtime on collaborative tables
DO $$
DECLARE
  rt_tbl TEXT;
BEGIN
  FOREACH rt_tbl IN ARRAY ARRAY[
    'tasks', 'task_subtasks', 'task_comments', 'submissions',
    'messages', 'announcements', 'notifications', 'activity_logs'
  ]
  LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I;', rt_tbl);
    EXCEPTION WHEN duplicate_object THEN
      NULL;
    END;
  END LOOP;
END $$;

-- Grant Data API access to anon & authenticated roles (RLS still enforces row-level control)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO anon, authenticated;

-- Storage policies for workspace-files bucket
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Allow workspace-files access'
  ) THEN
    CREATE POLICY "Allow workspace-files access" ON storage.objects
      FOR ALL TO anon, authenticated
      USING (bucket_id = 'workspace-files')
      WITH CHECK (bucket_id = 'workspace-files');
  END IF;
END $$;
