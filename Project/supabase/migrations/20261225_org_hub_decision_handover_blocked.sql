-- 1. Extend public.tasks with Blocked status + objective, reviewer_id, blocked_reason
DO $$
DECLARE
  c_name TEXT;
BEGIN
  FOR c_name IN
    SELECT con.conname
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'public'
      AND rel.relname = 'tasks'
      AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) ILIKE '%status%'
  LOOP
    EXECUTE format('ALTER TABLE public.tasks DROP CONSTRAINT %I', c_name);
  END LOOP;
END $$;

ALTER TABLE public.tasks
  ADD CONSTRAINT tasks_status_check
  CHECK (status IN ('To Do', 'In Progress', 'Pending Review', 'Revision Required', 'Blocked', 'Completed', 'On Hold'));

ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS objective TEXT,
  ADD COLUMN IF NOT EXISTS reviewer_id TEXT REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS blocked_reason TEXT;

CREATE INDEX IF NOT EXISTS idx_tasks_reviewer ON public.tasks(reviewer_id);

-- 2. Extend public.knowledge_documents with 5+ categories & governance fields
DO $$
DECLARE
  c_name TEXT;
BEGIN
  FOR c_name IN
    SELECT con.conname
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'public'
      AND rel.relname = 'knowledge_documents'
      AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) ILIKE '%category%'
  LOOP
    EXECUTE format('ALTER TABLE public.knowledge_documents DROP CONSTRAINT %I', c_name);
  END LOOP;
END $$;

ALTER TABLE public.knowledge_documents
  ADD CONSTRAINT knowledge_documents_category_check
  CHECK (category IN ('SOP', 'FAQ', 'Troubleshooting', 'Onboarding', 'Playbook', 'Policy'));

ALTER TABLE public.knowledge_documents
  ADD COLUMN IF NOT EXISTS owner_id TEXT REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS approver_id TEXT REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS review_date TEXT;

CREATE INDEX IF NOT EXISTS idx_knowledge_owner ON public.knowledge_documents(owner_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_approver ON public.knowledge_documents(approver_id);

-- 3. New organizational knowledge & governance tables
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

-- Indexes on foreign keys
CREATE INDEX IF NOT EXISTS idx_decision_logs_dept ON public.decision_logs(department_id);
CREATE INDEX IF NOT EXISTS idx_decision_logs_task ON public.decision_logs(task_id);
CREATE INDEX IF NOT EXISTS idx_decision_logs_approver ON public.decision_logs(approver_id);
CREATE INDEX IF NOT EXISTS idx_handovers_dept ON public.handovers(department_id);
CREATE INDEX IF NOT EXISTS idx_handovers_departing ON public.handovers(departing_member_id);
CREATE INDEX IF NOT EXISTS idx_handovers_successor ON public.handovers(successor_member_id);
CREATE INDEX IF NOT EXISTS idx_employee_expertise_user ON public.employee_expertise(user_id);
CREATE INDEX IF NOT EXISTS idx_task_message_links_task ON public.task_message_links(task_id);
CREATE INDEX IF NOT EXISTS idx_task_message_links_msg ON public.task_message_links(message_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON public.audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON public.audit_logs(actor_id);

-- RLS Policies
ALTER TABLE public.decision_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.handovers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_expertise ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_message_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'decision_logs', 'handovers', 'employee_expertise', 'task_message_links', 'audit_logs'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Authenticated read %1$s" ON public.%1$I', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "Authenticated insert %1$s" ON public.%1$I', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "Authenticated update %1$s" ON public.%1$I', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "Authenticated delete %1$s" ON public.%1$I', tbl);

    EXECUTE format(
      'CREATE POLICY "Authenticated read %1$s" ON public.%1$I FOR SELECT TO authenticated USING ((SELECT auth.uid()) IS NOT NULL)',
      tbl
    );
    EXECUTE format(
      'CREATE POLICY "Authenticated insert %1$s" ON public.%1$I FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) IS NOT NULL)',
      tbl
    );
    EXECUTE format(
      'CREATE POLICY "Authenticated update %1$s" ON public.%1$I FOR UPDATE TO authenticated USING ((SELECT auth.uid()) IS NOT NULL) WITH CHECK ((SELECT auth.uid()) IS NOT NULL)',
      tbl
    );
    EXECUTE format(
      'CREATE POLICY "Authenticated delete %1$s" ON public.%1$I FOR DELETE TO authenticated USING ((SELECT auth.uid()) IS NOT NULL)',
      tbl
    );
  END LOOP;
END $$;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.decision_logs,
  public.handovers,
  public.employee_expertise,
  public.task_message_links,
  public.audit_logs
TO anon, authenticated;

DO $$
DECLARE
  rt_tbl TEXT;
BEGIN
  FOREACH rt_tbl IN ARRAY ARRAY['decision_logs', 'handovers']
  LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I;', rt_tbl);
    EXCEPTION WHEN duplicate_object THEN
      NULL;
    END;
  END LOOP;
END $$;
