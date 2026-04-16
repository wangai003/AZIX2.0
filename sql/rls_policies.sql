-- Supabase RLS policy templates for users & communities

-- 1. Users table: allow authenticated users to insert their own profile
-- Run as: psql -d yourdb -f rls_policies.sql

-- Enable row level security
ALTER TABLE IF EXISTS public.users ENABLE ROW LEVEL SECURITY;

-- Allow inserts where auth.uid() matches uid
CREATE POLICY IF NOT EXISTS "users_insert_own" ON public.users
  FOR INSERT
  WITH CHECK (auth.uid() = uid);

-- Allow updates of own non-role fields
CREATE POLICY IF NOT EXISTS "users_update_own" ON public.users
  FOR UPDATE
  USING (auth.uid() = uid)
  WITH CHECK (auth.uid() = uid AND (role IS NOT DISTINCT FROM old.role OR auth.role() = 'admin'));

-- Allow select for authenticated users
CREATE POLICY IF NOT EXISTS "users_select_authenticated" ON public.users
  FOR SELECT
  USING (auth.role() IS NOT NULL OR auth.uid() IS NOT NULL);

-- Allow only admin to update role column via dedicated policy
CREATE POLICY IF NOT EXISTS "users_update_role_admin_only" ON public.users
  FOR UPDATE
  USING (auth.role() = 'admin')
  WITH CHECK (auth.role() = 'admin' OR role IS NULL);

-- 2. Communities table: restrict membership modifications
ALTER TABLE IF EXISTS public.communities ENABLE ROW LEVEL SECURITY;

-- Allow reading communities to authenticated users
CREATE POLICY IF NOT EXISTS "communities_select_auth" ON public.communities
  FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- Allow owners or admins to update community
CREATE POLICY IF NOT EXISTS "communities_update_owner_admin" ON public.communities
  FOR UPDATE
  USING (owner_id = auth.uid() OR auth.role() = 'admin')
  WITH CHECK (owner_id = auth.uid() OR auth.role() = 'admin');

-- Membership changes should be performed by a stored procedure or via checks
-- Deny direct arbitrary array updates by default; implement stored procedures

-- NOTES:
-- - Replace auth.role() with your method of exposing role in JWT (e.g., using Supabase custom claims).
-- - Test these policies in a staging environment before applying to production.
