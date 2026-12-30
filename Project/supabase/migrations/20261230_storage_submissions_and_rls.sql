-- Add real storage_path support on task submissions + expand submissions RLS + Realtime
ALTER TABLE public.submissions ADD COLUMN IF NOT EXISTS storage_path TEXT;

DROP POLICY IF EXISTS "Submissions group access" ON public.submissions;
CREATE POLICY "Submissions group access" ON public.submissions
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.tasks t
      WHERE t.id = submissions.task_id
        AND (
          t.created_by_id = (SELECT auth.uid())::text
          OR (t.department_id IS NOT NULL AND private.is_dept_member(t.department_id))
          OR EXISTS (
            SELECT 1 FROM public.task_assignees ta
            WHERE ta.task_id = t.id AND ta.user_id = (SELECT auth.uid())::text
          )
        )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tasks t
      WHERE t.id = submissions.task_id
        AND (
          t.created_by_id = (SELECT auth.uid())::text
          OR (t.department_id IS NOT NULL AND private.is_dept_member(t.department_id))
          OR EXISTS (
            SELECT 1 FROM public.task_assignees ta
            WHERE ta.task_id = t.id AND ta.user_id = (SELECT auth.uid())::text
          )
        )
    )
  );

DO $$
DECLARE
  rt_tbl TEXT;
BEGIN
  FOREACH rt_tbl IN ARRAY ARRAY[
    'departments', 'files', 'task_comments', 'knowledge_documents', 'decision_logs', 'handovers'
  ]
  LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I;', rt_tbl);
    EXCEPTION WHEN duplicate_object THEN
      NULL;
    END;
  END LOOP;
END $$;
