DROP POLICY "Verified or own or admin can view business profiles" ON public.business_profiles;

CREATE POLICY "Signed-out visitors can view verified business profiles"
  ON public.business_profiles FOR SELECT TO anon
  USING (is_verified = true);

CREATE POLICY "Verified or own or admin can view business profiles"
  ON public.business_profiles FOR SELECT TO authenticated
  USING ((is_verified = true) OR ((select auth.uid()) = user_id) OR (select public.has_role((select auth.uid()), 'admin'::public.app_role)));

DROP POLICY "Products visible from verified businesses" ON public.products;

CREATE POLICY "Signed-out visitors can view products of verified businesses"
  ON public.products FOR SELECT TO anon
  USING (EXISTS (SELECT 1 FROM public.business_profiles bp WHERE bp.id = products.business_id AND bp.is_verified = true AND bp.is_suspended = false));

CREATE POLICY "Products visible from verified businesses"
  ON public.products FOR SELECT TO authenticated
  USING (
    (EXISTS (SELECT 1 FROM public.business_profiles bp WHERE bp.id = products.business_id AND bp.is_verified = true AND bp.is_suspended = false))
    OR (EXISTS (SELECT 1 FROM public.business_profiles bp WHERE bp.id = products.business_id AND bp.user_id = (select auth.uid())))
    OR (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );