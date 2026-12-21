-- ============================================================================
-- WORKSPACE — Minimal Base Workspace (Zero Pre-Seeded Groups)
-- Users create or join their own isolated work groups after signing in.
-- Target Supabase Project: wfaxkftytkxzxikactzf
-- ============================================================================

INSERT INTO public.workspaces (id, name, slug, plan)
VALUES ('ws-main', 'All-in-One Workspace', 'my-organization', 'small-team')
ON CONFLICT (id) DO NOTHING;
