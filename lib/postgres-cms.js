import 'server-only';
import { randomUUID } from 'node:crypto';
import postgres from 'postgres';
import { FALLBACK_CONTENT } from './fallback-content';

const ALLOWED_TABLES = new Set([
  'admin_allowlist',
  'hero_section',
  'impact_items',
  'intelligence_settings',
  'intelligence_industries',
  'intelligence_steps',
  'intelligence_pathways',
  'about_section',
  'about_philosophy',
  'expertise_items',
  'work_projects',
  'work_clients',
  'services_items',
  'experience_items',
  'freelance_projects',
  'stack_groups',
  'credentials_certifications',
  'credentials_education',
  'contact_section',
  'contact_socials',
  'contact_faqs',
  'contact_inquiries',
  'site_settings',
  'admin_audit_logs'
]);

const JSONB_COLS = new Set(['services', 'tags', 'bullets', 'items', 'footer_links']);

let pgClient;
let pgInitPromise;

export function getPostgresUrl() {
  return String(process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim();
}

export function isPostgresConfigured() {
  return Boolean(getPostgresUrl());
}

function getSql() {
  const url = getPostgresUrl();
  if (!url) throw new Error('DATABASE_URL / POSTGRES_URL is not configured.');
  if (!pgClient) {
    pgClient = postgres(url, {
      max: 3,
      idle_timeout: 20,
      connect_timeout: 15,
      prepare: false
    });
  }
  return pgClient;
}

function assertValidTable(table) {
  if (!ALLOWED_TABLES.has(table)) {
    throw new Error(`Unsupported CMS table: ${table}`);
  }
  return table;
}

function assertValidColumn(col) {
  if (!/^[a-z][a-z0-9_]*$/.test(col)) {
    throw new Error(`Invalid column identifier: ${col}`);
  }
  return col;
}

const SCHEMA_STATEMENTS = `
CREATE TABLE IF NOT EXISTS admin_allowlist (
  id UUID PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS hero_section (
  id UUID PRIMARY KEY,
  headline_prefix TEXT NOT NULL DEFAULT '',
  highlight_word TEXT NOT NULL DEFAULT '',
  headline_suffix TEXT NOT NULL DEFAULT '',
  role_pill_text TEXT NOT NULL DEFAULT '',
  location_badge TEXT NOT NULL DEFAULT '',
  paragraph TEXT NOT NULL DEFAULT '',
  cta_primary_label TEXT NOT NULL DEFAULT '',
  cta_primary_url TEXT NOT NULL DEFAULT '',
  cta_primary_new_tab BOOLEAN NOT NULL DEFAULT false,
  cta_secondary_label TEXT NOT NULL DEFAULT '',
  cta_secondary_url TEXT NOT NULL DEFAULT '',
  cta_secondary_new_tab BOOLEAN NOT NULL DEFAULT false,
  cta_demo_label TEXT NOT NULL DEFAULT '',
  cta_demo_url TEXT NOT NULL DEFAULT '',
  cta_demo_new_tab BOOLEAN NOT NULL DEFAULT false,
  scroll_cue_text TEXT NOT NULL DEFAULT '',
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS impact_items (
  id UUID PRIMARY KEY,
  stat_value TEXT NOT NULL,
  label TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS intelligence_settings (
  id UUID PRIMARY KEY,
  kicker TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  explorer_heading TEXT NOT NULL DEFAULT '',
  console_title TEXT NOT NULL DEFAULT '',
  console_subtitle TEXT NOT NULL DEFAULT '',
  disclaimer TEXT NOT NULL DEFAULT '',
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS intelligence_industries (
  id UUID PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  role_name TEXT NOT NULL,
  services JSONB NOT NULL DEFAULT '[]'::jsonb,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS intelligence_steps (
  id UUID PRIMARY KEY,
  step_number TEXT NOT NULL,
  label TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS intelligence_pathways (
  id UUID PRIMARY KEY,
  goal_key TEXT NOT NULL UNIQUE,
  badge_code TEXT NOT NULL,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  recommended_solution TEXT NOT NULL,
  description TEXT NOT NULL,
  cta_label TEXT NOT NULL DEFAULT '',
  cta_url TEXT NOT NULL DEFAULT '',
  cta_new_tab BOOLEAN NOT NULL DEFAULT false,
  primary_cta_label TEXT NOT NULL DEFAULT '',
  primary_cta_url TEXT NOT NULL DEFAULT '',
  primary_cta_new_tab BOOLEAN NOT NULL DEFAULT false,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS about_section (
  id UUID PRIMARY KEY,
  kicker TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL DEFAULT '',
  narrative_lead TEXT NOT NULL DEFAULT '',
  narrative_body TEXT NOT NULL DEFAULT '',
  portrait_url TEXT NOT NULL DEFAULT '',
  profile_name TEXT NOT NULL DEFAULT '',
  profile_role TEXT NOT NULL DEFAULT '',
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS about_philosophy (
  id UUID PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS expertise_items (
  id UUID PRIMARY KEY,
  number_label TEXT NOT NULL DEFAULT '01',
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  icon_name TEXT NOT NULL DEFAULT 'code',
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS work_projects (
  id UUID PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  client TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '',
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
CREATE TABLE IF NOT EXISTS work_clients (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  logo_url TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL DEFAULT '',
  url_new_tab BOOLEAN NOT NULL DEFAULT true,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS services_items (
  id UUID PRIMARY KEY,
  eyebrow TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  scope_details TEXT NOT NULL DEFAULT '',
  price TEXT NOT NULL DEFAULT '',
  unit TEXT NOT NULL DEFAULT '',
  cta_label TEXT NOT NULL DEFAULT '',
  cta_url TEXT NOT NULL DEFAULT '',
  cta_new_tab BOOLEAN NOT NULL DEFAULT false,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS experience_items (
  id UUID PRIMARY KEY,
  role TEXT NOT NULL,
  company TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  bullets JSONB NOT NULL DEFAULT '[]'::jsonb,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS freelance_projects (
  id UUID PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  url TEXT NOT NULL DEFAULT '',
  url_new_tab BOOLEAN NOT NULL DEFAULT true,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS stack_groups (
  id UUID PRIMARY KEY,
  group_name TEXT NOT NULL,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS credentials_certifications (
  id UUID PRIMARY KEY,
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
CREATE TABLE IF NOT EXISTS credentials_education (
  id UUID PRIMARY KEY,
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
CREATE TABLE IF NOT EXISTS contact_section (
  id UUID PRIMARY KEY,
  kicker TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  cta_label TEXT NOT NULL DEFAULT '',
  cta_url TEXT NOT NULL DEFAULT '',
  cta_new_tab BOOLEAN NOT NULL DEFAULT false,
  email TEXT NOT NULL DEFAULT '',
  whatsapp_label TEXT NOT NULL DEFAULT '',
  whatsapp_url TEXT NOT NULL DEFAULT '',
  whatsapp_new_tab BOOLEAN NOT NULL DEFAULT true,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS contact_socials (
  id UUID PRIMARY KEY,
  label TEXT NOT NULL,
  url TEXT NOT NULL,
  open_in_new_tab BOOLEAN NOT NULL DEFAULT true,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS contact_faqs (
  id UUID PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS contact_inquiries (
  id UUID PRIMARY KEY,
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
CREATE TABLE IF NOT EXISTS site_settings (
  id UUID PRIMARY KEY,
  site_title TEXT NOT NULL DEFAULT '',
  meta_description TEXT NOT NULL DEFAULT '',
  og_image_url TEXT NOT NULL DEFAULT '',
  favicon_url TEXT NOT NULL DEFAULT '',
  footer_brand TEXT NOT NULL DEFAULT '',
  footer_copyright TEXT NOT NULL DEFAULT '',
  footer_links JSONB NOT NULL DEFAULT '[]'::jsonb,
  order_index INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id UUID PRIMARY KEY,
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
`;

async function seedIfEmpty(sql, table, rows) {
  if (!rows?.length) return;
  const countRes = await sql.unsafe(`SELECT COUNT(*)::int AS cnt FROM ${assertValidTable(table)}`);
  if ((countRes[0]?.cnt || 0) > 0) return;

  for (const row of rows) {
    const clean = { ...row };
    delete clean.created_at;
    delete clean.updated_at;
    if (!clean.id) clean.id = randomUUID();
    await pgInsertRow(table, clean, true);
  }
}

async function ensurePostgresReady() {
  if (!pgInitPromise) {
    pgInitPromise = (async () => {
      const sql = getSql();
      await sql.unsafe(SCHEMA_STATEMENTS);
      await seedIfEmpty(sql, 'hero_section', [FALLBACK_CONTENT.hero]);
      await seedIfEmpty(sql, 'impact_items', FALLBACK_CONTENT.impact);
      await seedIfEmpty(sql, 'intelligence_settings', [FALLBACK_CONTENT.intelligence.settings]);
      await seedIfEmpty(sql, 'intelligence_industries', FALLBACK_CONTENT.intelligence.industries);
      await seedIfEmpty(sql, 'intelligence_steps', FALLBACK_CONTENT.intelligence.steps);
      await seedIfEmpty(sql, 'intelligence_pathways', FALLBACK_CONTENT.intelligence.pathways);
      await seedIfEmpty(sql, 'about_section', [FALLBACK_CONTENT.about.section]);
      await seedIfEmpty(sql, 'about_philosophy', FALLBACK_CONTENT.about.philosophy);
      await seedIfEmpty(sql, 'expertise_items', FALLBACK_CONTENT.expertise);
      await seedIfEmpty(sql, 'work_projects', FALLBACK_CONTENT.work.projects);
      await seedIfEmpty(sql, 'work_clients', FALLBACK_CONTENT.work.clients);
      await seedIfEmpty(sql, 'services_items', FALLBACK_CONTENT.services);
      await seedIfEmpty(sql, 'experience_items', FALLBACK_CONTENT.experience.roles);
      await seedIfEmpty(sql, 'freelance_projects', FALLBACK_CONTENT.experience.freelance);
      await seedIfEmpty(sql, 'stack_groups', FALLBACK_CONTENT.stack);
      await seedIfEmpty(sql, 'credentials_certifications', FALLBACK_CONTENT.credentials.certifications);
      await seedIfEmpty(sql, 'credentials_education', FALLBACK_CONTENT.credentials.education);
      await seedIfEmpty(sql, 'contact_section', [FALLBACK_CONTENT.contact.section]);
      await seedIfEmpty(sql, 'contact_socials', FALLBACK_CONTENT.contact.socials);
      await seedIfEmpty(sql, 'contact_faqs', FALLBACK_CONTENT.contact.faqs);
      await seedIfEmpty(sql, 'site_settings', [FALLBACK_CONTENT.siteSettings]);
    })().catch((err) => {
      pgInitPromise = undefined;
      throw err;
    });
  }
  await pgInitPromise;
}

function serializeValue(sql, col, val) {
  if (JSONB_COLS.has(col)) {
    return sql.json(val ?? []);
  }
  return val;
}

export async function pgSelectRows(table, { onlyPublished = true } = {}) {
  await ensurePostgresReady();
  const sql = getSql();
  const t = assertValidTable(table);
  if (onlyPublished) {
    return sql.unsafe(`SELECT * FROM ${t} WHERE published = true ORDER BY order_index ASC, created_at ASC`);
  }
  return sql.unsafe(`SELECT * FROM ${t} ORDER BY order_index ASC, created_at ASC`);
}

export async function pgInsertRow(table, payload, skipEnsure = false) {
  if (!skipEnsure) await ensurePostgresReady();
  const sql = getSql();
  const t = assertValidTable(table);
  const record = { ...payload };
  delete record.created_at;
  delete record.updated_at;
  if (!record.id) record.id = randomUUID();

  const cols = Object.keys(record).map(assertValidColumn);
  const vals = cols.map((c) => serializeValue(sql, c, record[c]));
  const placeholders = cols.map((_, i) => `$${i + 1}`).join(', ');
  const query = `INSERT INTO ${t} (${cols.join(', ')}) VALUES (${placeholders}) ON CONFLICT (id) DO NOTHING RETURNING *`;
  const rows = await sql.unsafe(query, vals);
  return rows[0] || record;
}

export async function pgUpdateRow(table, id, payload) {
  await ensurePostgresReady();
  const sql = getSql();
  const t = assertValidTable(table);
  const record = { ...payload };
  delete record.id;
  delete record.created_at;
  delete record.updated_at;

  const cols = Object.keys(record).map(assertValidColumn);
  if (!cols.length) {
    const existing = await sql.unsafe(`SELECT * FROM ${t} WHERE id = $1`, [id]);
    return existing[0] || null;
  }

  const setClause = cols.map((c, i) => `${c} = $${i + 1}`).join(', ');
  const vals = [...cols.map((c) => serializeValue(sql, c, record[c])), id];
  const query = `UPDATE ${t} SET ${setClause}, updated_at = now() WHERE id = $${cols.length + 1} RETURNING *`;
  const rows = await sql.unsafe(query, vals);
  return rows[0] || null;
}

export async function pgDeleteRow(table, id) {
  await ensurePostgresReady();
  const sql = getSql();
  const t = assertValidTable(table);
  await sql.unsafe(`DELETE FROM ${t} WHERE id = $1`, [id]);
  return true;
}

export async function pgBatchReorderRows(table, orderedIds) {
  await ensurePostgresReady();
  const sql = getSql();
  const t = assertValidTable(table);
  await sql.begin(async (tx) => {
    for (let i = 0; i < orderedIds.length; i += 1) {
      await tx.unsafe(`UPDATE ${t} SET order_index = $1, updated_at = now() WHERE id = $2`, [i, orderedIds[i]]);
    }
  });
}
