import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { FALLBACK_CONTENT } from '../lib/fallback-content.js';

// Load .env / .env.local if invoked directly with node
async function loadLocalEnv() {
  for (const file of ['.env.local', '.env']) {
    try {
      const content = await readFile(path.join(process.cwd(), file), 'utf8');
      for (const line of content.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eq = trimmed.indexOf('=');
        if (eq <= 0) continue;
        const key = trimmed.slice(0, eq).trim();
        const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
        if (!process.env[key]) process.env[key] = val;
      }
    } catch {
      // Optional env file
    }
  }
}

await loadLocalEnv();

const SUPABASE_URL = String(process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const SERVICE_KEY = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const ADMIN_EMAILS = String(process.env.ADMIN_EMAILS || '')
  .split(',')
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('Error: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set before seeding.');
  process.exit(1);
}

async function upsertRows(table, rows) {
  if (!rows.length) return;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${encodeURIComponent(table)}?on_conflict=id`, {
    method: 'POST',
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal'
    },
    body: JSON.stringify(rows)
  });

  if (!res.ok) {
    const err = await res.text().catch(() => '');
    throw new Error(`Failed seeding ${table} (${res.status}): ${err}`);
  }
  console.log(`Seeded ${table}: ${rows.length} row(s)`);
}

async function upsertAllowlist(emails) {
  for (let i = 0; i < emails.length; i += 1) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/admin_allowlist?on_conflict=email`, {
      method: 'POST',
      headers: {
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal'
      },
      body: JSON.stringify({ email: emails[i], order_index: i, published: true })
    });
    if (!res.ok) {
      const err = await res.text().catch(() => '');
      throw new Error(`Failed seeding admin_allowlist: ${err}`);
    }
  }
  console.log(`Seeded admin_allowlist: ${emails.length} email(s)`);
}

async function main() {
  const c = FALLBACK_CONTENT;
  await upsertAllowlist(ADMIN_EMAILS);
  await upsertRows('hero_section', [c.hero]);
  await upsertRows('impact_items', c.impact);
  await upsertRows('intelligence_settings', [c.intelligence.settings]);
  await upsertRows('intelligence_industries', c.intelligence.industries);
  await upsertRows('intelligence_steps', c.intelligence.steps);
  await upsertRows('intelligence_pathways', c.intelligence.pathways);
  await upsertRows('about_section', [c.about.section]);
  await upsertRows('about_philosophy', c.about.philosophy);
  await upsertRows('expertise_items', c.expertise);
  await upsertRows('work_projects', c.work.projects);
  await upsertRows('work_clients', c.work.clients);
  await upsertRows('services_items', c.services);
  await upsertRows('experience_items', c.experience.roles);
  await upsertRows('freelance_projects', c.experience.freelance);
  await upsertRows('stack_groups', c.stack);
  await upsertRows('credentials_certifications', c.credentials.certifications);
  await upsertRows('credentials_education', c.credentials.education);
  await upsertRows('contact_section', [c.contact.section]);
  await upsertRows('contact_socials', c.contact.socials);
  await upsertRows('contact_faqs', c.contact.faqs);
  await upsertRows('site_settings', [c.siteSettings]);
  console.log('Seed completed cleanly.');
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
