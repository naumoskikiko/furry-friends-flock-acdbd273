-- 1. provider_blocked_slots: full rows only for the owning provider (admins keep their existing policy)
DROP POLICY IF EXISTS "Anyone can view blocked slots" ON public.provider_blocked_slots;

CREATE POLICY "Providers can view own blocked slots" ON public.provider_blocked_slots
  FOR SELECT TO authenticated
  USING (provider_id IN (SELECT cp.id FROM public.care_providers cp WHERE cp.user_id = (SELECT auth.uid())));

CREATE OR REPLACE FUNCTION public.get_provider_blocked_times(_provider_id uuid)
RETURNS TABLE(blocked_date date, blocked_time time without time zone, block_type text)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT s.blocked_date, s.blocked_time, s.block_type
  FROM public.provider_blocked_slots s
  JOIN public.care_providers cp ON cp.id = s.provider_id
  WHERE s.provider_id = _provider_id
    AND s.blocked_date >= current_date - 1
    AND (
      (cp.is_verified = true AND cp.is_suspended = false AND cp.is_banned = false)
      OR cp.user_id = auth.uid()
    )
  ORDER BY s.blocked_date
$$;
REVOKE EXECUTE ON FUNCTION public.get_provider_blocked_times(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_provider_blocked_times(uuid) TO authenticated, service_role;

-- 2. store_followers: only your own follows; the public number comes from a count
DROP POLICY IF EXISTS "Authenticated users can view store followers" ON public.store_followers;

CREATE POLICY "Users can view own store follows" ON public.store_followers
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE INDEX IF NOT EXISTS store_followers_store_id_idx ON public.store_followers (store_id);

CREATE OR REPLACE FUNCTION public.store_follower_count(_store_id uuid)
RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT count(*)::integer FROM public.store_followers WHERE store_id = _store_id
$$;
REVOKE EXECUTE ON FUNCTION public.store_follower_count(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.store_follower_count(uuid) TO authenticated, service_role;

-- 3. profiles: hidden from people the profile's owner has blocked
CREATE INDEX IF NOT EXISTS blocked_users_blocked_id_idx ON public.blocked_users (blocked_id, blocker_id);

CREATE OR REPLACE FUNCTION public.users_who_blocked_me()
RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT b.blocker_id FROM public.blocked_users b WHERE b.blocked_id = auth.uid()
$$;
REVOKE EXECUTE ON FUNCTION public.users_who_blocked_me() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.users_who_blocked_me() TO authenticated, service_role;

DROP POLICY IF EXISTS "Profiles are viewable by authenticated users" ON public.profiles;

CREATE POLICY "Profiles are viewable unless the owner blocked the viewer" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR user_id NOT IN (SELECT public.users_who_blocked_me())
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
    OR (SELECT public.has_role((SELECT auth.uid()), 'owner'::public.app_role))
  );