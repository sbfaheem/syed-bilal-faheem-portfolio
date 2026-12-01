import { z } from 'zod';

const DANGEROUS_PROTOCOL_RE = /^\s*(javascript|data|vbscript|file):/i;
const ANCHOR_RE = /^#[a-zA-Z0-9_-][a-zA-Z0-9_:-]*$/;
const RELATIVE_PATH_RE = /^\/(?!\/)[^\s"'<>]*$/;
const MAILTO_RE = /^mailto:[^\s@]+@[^\s@]+\.[^\s@]+(\?[^\s]*)?$/i;
const TEL_RE = /^tel:\+?[0-9][0-9\s()-]{5,24}$/i;

export function normalizeUrl(raw) {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return '';
  if (DANGEROUS_PROTOCOL_RE.test(trimmed)) return '';

  if (ANCHOR_RE.test(trimmed) || RELATIVE_PATH_RE.test(trimmed)) {
    return trimmed;
  }
  if (MAILTO_RE.test(trimmed)) {
    return 'mailto:' + trimmed.slice(7).trim();
  }
  if (TEL_RE.test(trimmed)) {
    return 'tel:' + trimmed.slice(4).replace(/[\s()-]/g, '');
  }
  if (/^https:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' && parsed.hostname.includes('.')) {
        return parsed.toString();
      }
    } catch {
      return '';
    }
  }
  return '';
}

export function isValidSafeUrl(raw, allowEmpty = false) {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return allowEmpty;
  if (DANGEROUS_PROTOCOL_RE.test(trimmed)) return false;
  return normalizeUrl(trimmed).length > 0;
}

export const requiredSafeUrlSchema = z
  .string()
  .trim()
  .min(1, 'URL is required')
  .refine((v) => isValidSafeUrl(v, false), {
    message: 'Only https://, mailto:, tel:, /path, or #anchor URLs are allowed'
  })
  .transform((v) => normalizeUrl(v));

export const optionalSafeUrlSchema = z
  .string()
  .trim()
  .default('')
  .refine((v) => isValidSafeUrl(v, true), {
    message: 'Only https://, mailto:, tel:, /path, or #anchor URLs are allowed'
  })
  .transform((v) => (v ? normalizeUrl(v) : ''));

export const linkSchema = z.object({
  label: z.string().trim().min(1, 'Link label is required').max(80),
  url: requiredSafeUrlSchema,
  open_in_new_tab: z.boolean().default(false)
});

export const baseRecordFields = {
  id: z.string().uuid().optional(),
  order_index: z.coerce.number().int().min(0).default(0),
  published: z.boolean().default(true)
};

export const heroSectionSchema = z.object({
  ...baseRecordFields,
  headline_prefix: z.string().trim().min(1, 'Headline prefix required').max(120),
  highlight_word: z.string().trim().min(1, 'Highlight word required').max(60),
  headline_suffix: z.string().trim().min(1, 'Headline suffix required').max(120),
  role_pill_text: z.string().trim().min(1, 'Role pill text required').max(120),
  location_badge: z.string().trim().min(1, 'Location badge required').max(80),
  paragraph: z.string().trim().min(1, 'Hero paragraph required').max(600),
  cta_primary_label: z.string().trim().min(1, 'Primary CTA label required').max(60),
  cta_primary_url: requiredSafeUrlSchema,
  cta_primary_new_tab: z.boolean().default(false),
  cta_secondary_label: z.string().trim().min(1, 'Secondary CTA label required').max(60),
  cta_secondary_url: requiredSafeUrlSchema,
  cta_secondary_new_tab: z.boolean().default(false),
  cta_demo_label: z.string().trim().min(1, 'Demo CTA label required').max(80),
  cta_demo_url: requiredSafeUrlSchema,
  cta_demo_new_tab: z.boolean().default(false),
  scroll_cue_text: z.string().trim().min(1, 'Scroll cue required').max(60)
});

export const impactItemSchema = z.object({
  ...baseRecordFields,
  stat_value: z.string().trim().min(1, 'Stat value is required').max(20),
  label: z.string().trim().min(1, 'Stat label is required').max(100)
});

export const intelligenceSettingsSchema = z.object({
  ...baseRecordFields,
  kicker: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1).max(80),
  description: z.string().trim().min(1).max(500),
  explorer_heading: z.string().trim().min(1).max(120),
  console_title: z.string().trim().min(1).max(120),
  console_subtitle: z.string().trim().min(1).max(120),
  disclaimer: z.string().trim().min(1).max(300)
});

export const intelligenceIndustrySchema = z.object({
  ...baseRecordFields,
  slug: z.string().trim().min(1).max(40).regex(/^[a-z0-9-]+$/, 'Lowercase letters, numbers, and hyphens only'),
  label: z.string().trim().min(1).max(60),
  role_name: z.string().trim().min(1).max(80),
  services: z.array(z.string().trim().min(1).max(80)).min(1, 'At least one service is required')
});

export const intelligenceStepSchema = z.object({
  ...baseRecordFields,
  step_number: z.string().trim().min(1).max(10),
  label: z.string().trim().min(1).max(80)
});

export const intelligencePathwaySchema = z.object({
  ...baseRecordFields,
  goal_key: z.string().trim().min(1).max(40).regex(/^[a-z0-9-]+$/),
  badge_code: z.string().trim().min(1).max(20),
  category: z.string().trim().min(1).max(60),
  title: z.string().trim().min(1).max(120),
  subtitle: z.string().trim().max(120).default(''),
  recommended_solution: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(400),
  cta_label: z.string().trim().min(1).max(60),
  cta_url: requiredSafeUrlSchema,
  cta_new_tab: z.boolean().default(false),
  primary_cta_label: z.string().trim().min(1).max(60),
  primary_cta_url: requiredSafeUrlSchema,
  primary_cta_new_tab: z.boolean().default(false)
});

export const aboutSectionSchema = z.object({
  ...baseRecordFields,
  kicker: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1).max(80),
  narrative_lead: z.string().trim().min(1).max(600),
  narrative_body: z.string().trim().min(1).max(1200),
  portrait_url: optionalSafeUrlSchema,
  profile_name: z.string().trim().min(1).max(80),
  profile_role: z.string().trim().min(1).max(120)
});

export const aboutPhilosophySchema = z.object({
  ...baseRecordFields,
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(400)
});

export const expertiseItemSchema = z.object({
  ...baseRecordFields,
  number_label: z.string().trim().min(1).max(10),
  title: z.string().trim().min(1).max(100),
  description: z.string().trim().min(1).max(400),
  icon_name: z.enum(['code', 'chart', 'brain', 'film', 'layers', 'sparkles']).default('code')
});

export const workProjectSchema = z.object({
  ...baseRecordFields,
  slug: z.string().trim().min(1, 'Slug is required').max(80).regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(1, 'Title is required').max(140),
  client: z.string().trim().max(120).default(''),
  category: z.string().trim().min(1).max(80),
  impact_metric: z.string().trim().max(120).default(''),
  description: z.string().trim().min(1).max(500),
  details: z.string().trim().max(1500).default(''),
  thumbnail_url: optionalSafeUrlSchema,
  case_study_url: optionalSafeUrlSchema,
  case_study_new_tab: z.boolean().default(false),
  live_url: optionalSafeUrlSchema,
  live_new_tab: z.boolean().default(true),
  tags: z.array(z.string().trim().min(1).max(40)).default([]),
  featured: z.boolean().default(false)
});

export const workClientSchema = z.object({
  ...baseRecordFields,
  name: z.string().trim().min(1, 'Client name is required').max(120),
  logo_url: optionalSafeUrlSchema,
  url: optionalSafeUrlSchema,
  url_new_tab: z.boolean().default(true)
});

export const serviceItemSchema = z.object({
  ...baseRecordFields,
  eyebrow: z.string().trim().max(60).default(''),
  title: z.string().trim().min(1, 'Service title is required').max(120),
  description: z.string().trim().min(1).max(400),
  scope_details: z.string().trim().max(500).default(''),
  price: z.string().trim().max(40).default(''),
  unit: z.string().trim().max(40).default(''),
  cta_label: z.string().trim().min(1).max(60),
  cta_url: requiredSafeUrlSchema,
  cta_new_tab: z.boolean().default(false)
});

export const experienceItemSchema = z.object({
  ...baseRecordFields,
  role: z.string().trim().min(1, 'Role is required').max(120),
  company: z.string().trim().min(1, 'Company is required').max(140),
  location: z.string().trim().max(120).default(''),
  start_date: z.string().trim().min(1).max(40),
  end_date: z.string().trim().min(1).max(40).default('Present'),
  summary: z.string().trim().min(1).max(800),
  bullets: z.array(z.string().trim().min(1).max(300)).default([])
});

export const freelanceProjectSchema = z.object({
  ...baseRecordFields,
  title: z.string().trim().min(1, 'Project title is required').max(120),
  description: z.string().trim().min(1).max(500),
  url: optionalSafeUrlSchema,
  url_new_tab: z.boolean().default(true)
});

export const stackItemEntrySchema = z.object({
  name: z.string().trim().min(1, 'Tech name required').max(60),
  url: optionalSafeUrlSchema
});

export const stackGroupSchema = z.object({
  ...baseRecordFields,
  group_name: z.string().trim().min(1, 'Group name required').max(80),
  items: z.array(stackItemEntrySchema).default([])
});

export const certificationSchema = z.object({
  ...baseRecordFields,
  type_label: z.string().trim().min(1).max(60).default('Certification'),
  title: z.string().trim().min(1, 'Title is required').max(140),
  issuer: z.string().trim().max(120).default(''),
  date_label: z.string().trim().max(60).default(''),
  description: z.string().trim().max(500).default(''),
  credential_url: optionalSafeUrlSchema,
  credential_new_tab: z.boolean().default(true)
});

export const educationSchema = z.object({
  ...baseRecordFields,
  degree: z.string().trim().min(1, 'Degree is required').max(140),
  institution: z.string().trim().min(1, 'Institution is required').max(140),
  location: z.string().trim().max(120).default(''),
  date_label: z.string().trim().max(60).default(''),
  description: z.string().trim().max(500).default('')
});

export const contactSectionSchema = z.object({
  ...baseRecordFields,
  kicker: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1).max(80),
  body: z.string().trim().min(1).max(500),
  cta_label: z.string().trim().min(1).max(60),
  cta_url: requiredSafeUrlSchema,
  cta_new_tab: z.boolean().default(false),
  email: z.string().trim().email('Valid email required'),
  whatsapp_label: z.string().trim().min(1).max(40),
  whatsapp_url: requiredSafeUrlSchema,
  whatsapp_new_tab: z.boolean().default(true)
});

export const contactSocialSchema = z.object({
  ...baseRecordFields,
  label: z.string().trim().min(1, 'Social label is required').max(60),
  url: requiredSafeUrlSchema,
  open_in_new_tab: z.boolean().default(true)
});

export const contactFaqSchema = z.object({
  ...baseRecordFields,
  question: z.string().trim().min(1).max(200),
  answer: z.string().trim().min(1).max(800)
});

export const contactInquiryInputSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  email: z.string().trim().email('Valid email is required'),
  phone: z.string().trim().max(40).default(''),
  project_type: z.string().trim().max(120).default(''),
  message: z.string().trim().min(5, 'Please include project details').max(4000)
});

export const siteSettingsSchema = z.object({
  ...baseRecordFields,
  site_title: z.string().trim().min(1).max(140),
  meta_description: z.string().trim().max(320),
  og_image_url: optionalSafeUrlSchema,
  favicon_url: optionalSafeUrlSchema,
  footer_brand: z.string().trim().min(1).max(120),
  footer_copyright: z.string().trim().min(1).max(160),
  footer_links: z.array(linkSchema).min(1)
});

export const SECTION_SCHEMA_MAP = {
  hero_section: heroSectionSchema,
  impact_items: impactItemSchema,
  intelligence_settings: intelligenceSettingsSchema,
  intelligence_industries: intelligenceIndustrySchema,
  intelligence_steps: intelligenceStepSchema,
  intelligence_pathways: intelligencePathwaySchema,
  about_section: aboutSectionSchema,
  about_philosophy: aboutPhilosophySchema,
  expertise_items: expertiseItemSchema,
  work_projects: workProjectSchema,
  work_clients: workClientSchema,
  services_items: serviceItemSchema,
  experience_items: experienceItemSchema,
  freelance_projects: freelanceProjectSchema,
  stack_groups: stackGroupSchema,
  credentials_certifications: certificationSchema,
  credentials_education: educationSchema,
  contact_section: contactSectionSchema,
  contact_socials: contactSocialSchema,
  contact_faqs: contactFaqSchema,
  contact_inquiries: z.object({ id: z.string().uuid().optional(), is_read: z.boolean().optional() }),
  site_settings: siteSettingsSchema
};

export const SINGLETON_TABLES = new Set([
  'hero_section',
  'intelligence_settings',
  'about_section',
  'contact_section',
  'site_settings'
]);

export const TABLE_CACHE_TAGS = {
  hero_section: 'cms:hero',
  impact_items: 'cms:impact',
  intelligence_settings: 'cms:intelligence',
  intelligence_industries: 'cms:intelligence',
  intelligence_steps: 'cms:intelligence',
  intelligence_pathways: 'cms:intelligence',
  about_section: 'cms:about',
  about_philosophy: 'cms:about',
  expertise_items: 'cms:expertise',
  work_projects: 'cms:work',
  work_clients: 'cms:work',
  services_items: 'cms:services',
  experience_items: 'cms:experience',
  freelance_projects: 'cms:experience',
  stack_groups: 'cms:stack',
  credentials_certifications: 'cms:credentials',
  credentials_education: 'cms:credentials',
  contact_section: 'cms:contact',
  contact_socials: 'cms:contact',
  contact_faqs: 'cms:contact',
  contact_inquiries: 'cms:inquiries',
  site_settings: 'cms:settings'
};

export function escapeText(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);
}

export function formatZodErrors(zodError) {
  const fields = {};
  for (const issue of zodError.issues || []) {
    const key = issue.path?.length ? issue.path.join('.') : '_form';
    if (!fields[key]) fields[key] = issue.message;
  }
  return fields;
}
