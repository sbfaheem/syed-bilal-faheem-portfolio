-- Row Level Security & Storage Bucket Policies
-- Anonymous users: SELECT only where published = true (no access to inbox/audit/allowlist).
-- Authenticated Admin users: Full SELECT/INSERT/UPDATE/DELETE verified against public.admin_allowlist.

CREATE OR REPLACE FUNCTION public.is_admin_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_allowlist a
    WHERE lower(a.email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
  );
$$;

DO $$
DECLARE
  public_tbl TEXT;
  private_tbl TEXT;
BEGIN
  FOR public_tbl IN
    SELECT unnest(ARRAY[
      'hero_section', 'impact_items', 'intelligence_settings',
      'intelligence_industries', 'intelligence_steps', 'intelligence_pathways',
      'about_section', 'about_philosophy', 'expertise_items', 'work_projects',
      'work_clients', 'services_items', 'experience_items', 'freelance_projects',
      'stack_groups', 'credentials_certifications', 'credentials_education',
      'contact_section', 'contact_socials', 'contact_faqs', 'site_settings'
    ])
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', public_tbl);
    EXECUTE format('DROP POLICY IF EXISTS "public_read_published" ON public.%I;', public_tbl);
    EXECUTE format('CREATE POLICY "public_read_published" ON public.%I FOR SELECT TO anon, authenticated USING (published = true);', public_tbl);

    EXECUTE format('DROP POLICY IF EXISTS "admin_read_all" ON public.%I;', public_tbl);
    EXECUTE format('CREATE POLICY "admin_read_all" ON public.%I FOR SELECT TO authenticated USING (public.is_admin_user());', public_tbl);

    EXECUTE format('DROP POLICY IF EXISTS "admin_insert" ON public.%I;', public_tbl);
    EXECUTE format('CREATE POLICY "admin_insert" ON public.%I FOR INSERT TO authenticated WITH CHECK (public.is_admin_user());', public_tbl);

    EXECUTE format('DROP POLICY IF EXISTS "admin_update" ON public.%I;', public_tbl);
    EXECUTE format('CREATE POLICY "admin_update" ON public.%I FOR UPDATE TO authenticated USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());', public_tbl);

    EXECUTE format('DROP POLICY IF EXISTS "admin_delete" ON public.%I;', public_tbl);
    EXECUTE format('CREATE POLICY "admin_delete" ON public.%I FOR DELETE TO authenticated USING (public.is_admin_user());', public_tbl);
  END LOOP;

  FOR private_tbl IN
    SELECT unnest(ARRAY['admin_allowlist', 'admin_audit_logs', 'contact_inquiries'])
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', private_tbl);
    EXECUTE format('DROP POLICY IF EXISTS "admin_only_all" ON public.%I;', private_tbl);
    EXECUTE format('CREATE POLICY "admin_only_all" ON public.%I FOR ALL TO authenticated USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());', private_tbl);
  END LOOP;
END $$;

-- Public contact form submission policy (validated server-side via service role or explicit insert)
DROP POLICY IF EXISTS "public_insert_inquiry" ON public.contact_inquiries;
CREATE POLICY "public_insert_inquiry"
  ON public.contact_inquiries
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (char_length(name) > 0 AND char_length(email) > 3 AND char_length(message) > 0);

-- Supabase Storage bucket: portfolio-media (public read, admin-only write, 5MB limit)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'portfolio-media',
  'portfolio-media',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DROP POLICY IF EXISTS "public_media_read" ON storage.objects;
CREATE POLICY "public_media_read"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'portfolio-media');

DROP POLICY IF EXISTS "admin_media_write" ON storage.objects;
CREATE POLICY "admin_media_write"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'portfolio-media' AND public.is_admin_user());

DROP POLICY IF EXISTS "admin_media_update" ON storage.objects;
CREATE POLICY "admin_media_update"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'portfolio-media' AND public.is_admin_user())
  WITH CHECK (bucket_id = 'portfolio-media' AND public.is_admin_user());

DROP POLICY IF EXISTS "admin_media_delete" ON storage.objects;
CREATE POLICY "admin_media_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'portfolio-media' AND public.is_admin_user());
