-- Portfolio CMS Schema: 11 Sections + Site Settings + Admin Allowlist + Audit + Inbox
-- Every content table contains id, order_index, published, created_at, updated_at.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Allowed admin emails (mirrors ADMIN_EMAILS for Postgres RLS enforcement)
CREATE TABLE IF NOT EXISTS public.admin_allowlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1. Hero (singleton)
CREATE TABLE IF NOT EXISTS public.hero_section (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  headline_prefix TEXT NOT NULL DEFAULT 'Syed Bilal builds,',
  highlight_word TEXT NOT NULL DEFAULT 'analyzes,',
  headline_suffix TEXT NOT NULL DEFAULT 'and edits stories.',
  role_pill_text TEXT NOT NULL DEFAULT 'SOFTWARE · DATA · AI SOLUTIONS · VIDEO EDITING',
  location_badge TEXT NOT NULL DEFAULT 'KARACHI, PAKISTAN',
  paragraph TEXT NOT NULL DEFAULT '',
  cta_primary_label TEXT NOT NULL DEFAULT 'Let’s Talk',
  cta_primary_url TEXT NOT NULL DEFAULT '/contact#project-form',
  cta_primary_new_tab BOOLEAN NOT NULL DEFAULT false,
  cta_secondary_label TEXT NOT NULL DEFAULT 'Explore Solutions',
  cta_secondary_url TEXT NOT NULL DEFAULT '#solutions',
  cta_secondary_new_tab BOOLEAN NOT NULL DEFAULT false,
  cta_demo_label TEXT NOT NULL DEFAULT 'Try the AI receptionist demo',
  cta_demo_url TEXT NOT NULL DEFAULT '#ai-experience',
  cta_demo_new_tab BOOLEAN NOT NULL DEFAULT false,
  scroll_cue_text TEXT NOT NULL DEFAULT 'Scroll to descend',
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Impact (list)
CREATE TABLE IF NOT EXISTS public.impact_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stat_value TEXT NOT NULL,
  label TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Intelligence (singleton + industries + workflow steps + pathway goals)
CREATE TABLE IF NOT EXISTS public.intelligence_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kicker TEXT NOT NULL DEFAULT '03 · Interactive Lab',
  title TEXT NOT NULL DEFAULT 'Intelligence.',
  description TEXT NOT NULL DEFAULT '',
  explorer_heading TEXT NOT NULL DEFAULT 'What would you like to improve?',
  console_title TEXT NOT NULL DEFAULT 'AI Appointment Receptionist',
  console_subtitle TEXT NOT NULL DEFAULT 'Interactive simulation',
  disclaimer TEXT NOT NULL DEFAULT '',
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.intelligence_industries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  role_name TEXT NOT NULL,
  services JSONB NOT NULL DEFAULT '[]'::jsonb,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.intelligence_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  step_number TEXT NOT NULL,
  label TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.intelligence_pathways (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_key TEXT NOT NULL UNIQUE,
  badge_code TEXT NOT NULL,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  recommended_solution TEXT NOT NULL,
  description TEXT NOT NULL,
  cta_label TEXT NOT NULL DEFAULT 'Try the demo',
  cta_url TEXT NOT NULL DEFAULT '#receptionist-console',
  cta_new_tab BOOLEAN NOT NULL DEFAULT false,
  primary_cta_label TEXT NOT NULL DEFAULT 'Let’s Talk',
  primary_cta_url TEXT NOT NULL DEFAULT '/contact#project-form',
  primary_cta_new_tab BOOLEAN NOT NULL DEFAULT false,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. About (singleton + philosophy items)
CREATE TABLE IF NOT EXISTS public.about_section (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kicker TEXT NOT NULL DEFAULT '04 · Narrative',
  title TEXT NOT NULL DEFAULT 'About.',
  narrative_lead TEXT NOT NULL,
  narrative_body TEXT NOT NULL,
  portrait_url TEXT NOT NULL DEFAULT '/assets/resumeimg-000.jpg',
  profile_name TEXT NOT NULL DEFAULT 'Syed Bilal Faheem',
  profile_role TEXT NOT NULL DEFAULT 'Technology Consultant · Software Engineer',
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.about_philosophy (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Expertise (list)
CREATE TABLE IF NOT EXISTS public.expertise_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  number_label TEXT NOT NULL DEFAULT '01',
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  icon_name TEXT NOT NULL DEFAULT 'code',
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Work (projects + clients strip)
CREATE TABLE IF NOT EXISTS public.work_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  client TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'AI & Web Projects',
  impact_metric TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  thumbnail_url TEXT NOT NULL DEFAULT '',
  case_study_url TEXT NOT NULL DEFAULT '',
  case_study_new_tab BOOLEAN NOT NULL DEFAULT false,
  live_url TEXT NOT NULL DEFAULT '',
  live_new_tab BOOLEAN NOT NULL DEFAULT true,
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  featured BOOLEAN NOT NULL DEFAULT false,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.work_clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  logo_url TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL DEFAULT '',
  url_new_tab BOOLEAN NOT NULL DEFAULT true,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Services (list)
CREATE TABLE IF NOT EXISTS public.services_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  eyebrow TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  scope_details TEXT NOT NULL DEFAULT '',
  price TEXT NOT NULL DEFAULT '',
  unit TEXT NOT NULL DEFAULT '',
  cta_label TEXT NOT NULL DEFAULT 'Let’s Talk',
  cta_url TEXT NOT NULL DEFAULT '/contact#project-form',
  cta_new_tab BOOLEAN NOT NULL DEFAULT false,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Experience (career roles + freelance projects)
CREATE TABLE IF NOT EXISTS public.experience_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role TEXT NOT NULL,
  company TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL DEFAULT 'Present',
  summary TEXT NOT NULL DEFAULT '',
  bullets JSONB NOT NULL DEFAULT '[]'::jsonb,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.freelance_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  url TEXT NOT NULL DEFAULT '',
  url_new_tab BOOLEAN NOT NULL DEFAULT true,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Stack (groups + items JSONB with optional URLs)
CREATE TABLE IF NOT EXISTS public.stack_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_name TEXT NOT NULL,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. Credentials (certifications + education)
CREATE TABLE IF NOT EXISTS public.credentials_certifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type_label TEXT NOT NULL DEFAULT 'Certification',
  title TEXT NOT NULL,
  issuer TEXT NOT NULL DEFAULT '',
  date_label TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  credential_url TEXT NOT NULL DEFAULT '',
  credential_new_tab BOOLEAN NOT NULL DEFAULT true,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.credentials_education (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  degree TEXT NOT NULL,
  institution TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  date_label TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 11. Contact (singleton + socials + faqs + inquiries inbox)
CREATE TABLE IF NOT EXISTS public.contact_section (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kicker TEXT NOT NULL DEFAULT '11 · Finale',
  title TEXT NOT NULL DEFAULT 'Contact.',
  body TEXT NOT NULL,
  cta_label TEXT NOT NULL DEFAULT 'Let’s Talk',
  cta_url TEXT NOT NULL DEFAULT '/contact#project-form',
  cta_new_tab BOOLEAN NOT NULL DEFAULT false,
  email TEXT NOT NULL DEFAULT 'bilalfaheem47@gmail.com',
  whatsapp_label TEXT NOT NULL DEFAULT 'WhatsApp',
  whatsapp_url TEXT NOT NULL DEFAULT 'https://wa.me/923362607836',
  whatsapp_new_tab BOOLEAN NOT NULL DEFAULT true,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.contact_socials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  label TEXT NOT NULL,
  url TEXT NOT NULL,
  open_in_new_tab BOOLEAN NOT NULL DEFAULT true,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.contact_faqs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.contact_inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  project_type TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12. Site Settings (singleton) + Audit Log
CREATE TABLE IF NOT EXISTS public.site_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_title TEXT NOT NULL DEFAULT 'Syed Bilal — Software, Data, AI & Media',
  meta_description TEXT NOT NULL DEFAULT '',
  og_image_url TEXT NOT NULL DEFAULT '',
  favicon_url TEXT NOT NULL DEFAULT '/assets/favicon.svg',
  footer_brand TEXT NOT NULL DEFAULT 'SB · Syed Bilal Faheem',
  footer_copyright TEXT NOT NULL DEFAULT 'Syed Bilal Faheem. All rights reserved.',
  footer_links JSONB NOT NULL DEFAULT '[]'::jsonb,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_email TEXT NOT NULL,
  section_key TEXT NOT NULL,
  action TEXT NOT NULL,
  target_id TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes on order_index and published for fast ISR reads
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN
    SELECT unnest(ARRAY[
      'admin_allowlist', 'hero_section', 'impact_items', 'intelligence_settings',
      'intelligence_industries', 'intelligence_steps', 'intelligence_pathways',
      'about_section', 'about_philosophy', 'expertise_items', 'work_projects',
      'work_clients', 'services_items', 'experience_items', 'freelance_projects',
      'stack_groups', 'credentials_certifications', 'credentials_education',
      'contact_section', 'contact_socials', 'contact_faqs', 'contact_inquiries',
      'site_settings', 'admin_audit_logs'
    ])
  LOOP
    EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON public.%I (published, order_index);', 'idx_' || tbl || '_pub_order', tbl);
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.%I;', 'trg_' || tbl || '_touch', tbl);
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();', 'trg_' || tbl || '_touch', tbl);
  END LOOP;
END $$;
