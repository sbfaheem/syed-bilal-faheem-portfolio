import {
  buildAuthCookieHeaders,
  jsonNoStore,
  requireAdminUser,
  verifyCsrfOrigin
} from '../../../../lib/auth';
import { revalidateCmsSection } from '../../../../lib/content';
import { FALLBACK_CONTENT } from '../../../../lib/fallback-content';
import {
  batchReorderRows,
  deleteRow,
  insertRow,
  isCmsWriteConfigured,
  selectRows,
  updateRow
} from '../../../../lib/supabase';
import {
  formatZodErrors,
  SECTION_SCHEMA_MAP,
  SINGLETON_TABLES
} from '../../../../lib/validation';

function withRefreshedCookies(admin, init = {}) {
  if (!admin?.refreshed) return init;
  const headers = new Headers(init.headers || {});
  for (const cookie of buildAuthCookieHeaders(admin.accessToken, admin.refreshToken)) {
    headers.append('Set-Cookie', cookie);
  }
  return { ...init, headers };
}

function getFallbackBundle() {
  return {
    configured: false,
    data: {
      hero_section: [FALLBACK_CONTENT.hero],
      impact_items: FALLBACK_CONTENT.impact,
      intelligence_settings: [FALLBACK_CONTENT.intelligence.settings],
      intelligence_industries: FALLBACK_CONTENT.intelligence.industries,
      intelligence_steps: FALLBACK_CONTENT.intelligence.steps,
      intelligence_pathways: FALLBACK_CONTENT.intelligence.pathways,
      about_section: [FALLBACK_CONTENT.about.section],
      about_philosophy: FALLBACK_CONTENT.about.philosophy,
      expertise_items: FALLBACK_CONTENT.expertise,
      work_projects: FALLBACK_CONTENT.work.projects,
      work_clients: FALLBACK_CONTENT.work.clients,
      services_items: FALLBACK_CONTENT.services,
      experience_items: FALLBACK_CONTENT.experience.roles,
      freelance_projects: FALLBACK_CONTENT.experience.freelance,
      stack_groups: FALLBACK_CONTENT.stack,
      credentials_certifications: FALLBACK_CONTENT.credentials.certifications,
      credentials_education: FALLBACK_CONTENT.credentials.education,
      contact_section: [FALLBACK_CONTENT.contact.section],
      contact_socials: FALLBACK_CONTENT.contact.socials,
      contact_faqs: FALLBACK_CONTENT.contact.faqs,
      contact_inquiries: [],
      site_settings: [FALLBACK_CONTENT.siteSettings],
      admin_audit_logs: []
    }
  };
}

async function logAudit(actorEmail, sectionKey, action, targetId, summary) {
  try {
    await insertRow('admin_audit_logs', {
      actor_email: actorEmail,
      section_key: sectionKey,
      action,
      target_id: String(targetId || ''),
      summary,
      order_index: 0,
      published: true
    });
  } catch {
    // Non-blocking audit logging
  }
}

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return jsonNoStore({ error: 'Unauthorized: sign in as an allowlisted admin.' }, { status: 401 });
  }

  if (!isCmsWriteConfigured()) {
    const fb = getFallbackBundle();
    return jsonNoStore(
      { ok: true, email: admin.email, ...fb },
      withRefreshedCookies(admin)
    );
  }

  const tables = [
    ...Object.keys(SECTION_SCHEMA_MAP),
    'admin_audit_logs'
  ];

  const entries = await Promise.all(
    tables.map(async (table) => {
      try {
        const rows = await selectRows(table, { onlyPublished: false, useServiceRole: true });
        return [table, rows || []];
      } catch {
        return [table, []];
      }
    })
  );

  return jsonNoStore(
    {
      ok: true,
      configured: true,
      email: admin.email,
      data: Object.fromEntries(entries)
    },
    withRefreshedCookies(admin)
  );
}

export async function POST(request) {
  if (!verifyCsrfOrigin(request)) {
    return jsonNoStore({ error: 'Invalid request origin.' }, { status: 403 });
  }
  const admin = await requireAdminUser();
  if (!admin) {
    return jsonNoStore({ error: 'Unauthorized.' }, { status: 401 });
  }
  if (!isCmsWriteConfigured()) {
    return jsonNoStore(
      { error: 'No database is connected on Vercel yet. Attach Postgres (DATABASE_URL) in Vercel Storage or add Supabase env vars per ADMIN_SETUP.md.' },
      { status: 503 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonNoStore({ error: 'Invalid JSON.' }, { status: 400 });
  }

  const table = String(body?.table || '');
  const schema = SECTION_SCHEMA_MAP[table];
  if (!schema || table === 'contact_inquiries') {
    return jsonNoStore({ error: 'Unsupported section table.' }, { status: 400 });
  }

  // Handle Duplicate Action
  if (body.action === 'duplicate' && body.id) {
    if (SINGLETON_TABLES.has(table)) {
      return jsonNoStore({ error: 'Cannot duplicate a singleton section.' }, { status: 400 });
    }
    const existingRows = await selectRows(table, { onlyPublished: false, useServiceRole: true });
    const source = existingRows.find((r) => r.id === body.id);
    if (!source) return jsonNoStore({ error: 'Source record not found.' }, { status: 404 });

    const { id: _id, created_at: _c, updated_at: _u, ...cloneFields } = source;
    if (cloneFields.slug) cloneFields.slug = `${cloneFields.slug}-copy-${Date.now().toString().slice(-4)}`;
    if (cloneFields.goal_key) cloneFields.goal_key = `${cloneFields.goal_key}-${Date.now().toString().slice(-4)}`;
    if (cloneFields.title) cloneFields.title = `${cloneFields.title} (Copy)`;
    if (cloneFields.name) cloneFields.name = `${cloneFields.name} (Copy)`;
    if (cloneFields.role) cloneFields.role = `${cloneFields.role} (Copy)`;
    cloneFields.published = false;
    cloneFields.order_index = existingRows.length;

    const created = await insertRow(table, cloneFields);
    await logAudit(admin.email, table, 'duplicate', created?.id, `Duplicated ${table} record`);
    revalidateCmsSection(table);
    return jsonNoStore({ ok: true, row: created }, withRefreshedCookies(admin, { status: 201 }));
  }

  if (SINGLETON_TABLES.has(table)) {
    const existing = await selectRows(table, { onlyPublished: false, useServiceRole: true });
    if (existing?.length >= 1) {
      return jsonNoStore({ error: 'Singleton record already exists; update it instead.' }, { status: 400 });
    }
  }

  const parsed = schema.safeParse(body.data);
  if (!parsed.success) {
    return jsonNoStore(
      { error: 'Validation error.', fieldErrors: formatZodErrors(parsed.error) },
      { status: 400 }
    );
  }

  const existing = await selectRows(table, { onlyPublished: false, useServiceRole: true });
  const payload = {
    ...parsed.data,
    order_index: parsed.data.order_index ?? existing.length
  };
  delete payload.id;

  try {
    const row = await insertRow(table, payload);
    await logAudit(admin.email, table, 'create', row?.id, `Created item in ${table}`);
    revalidateCmsSection(table);
    return jsonNoStore({ ok: true, row }, withRefreshedCookies(admin, { status: 201 }));
  } catch (err) {
    return jsonNoStore({ error: err?.message || 'Create failed.' }, { status: 500 });
  }
}

export async function PATCH(request) {
  if (!verifyCsrfOrigin(request)) {
    return jsonNoStore({ error: 'Invalid request origin.' }, { status: 403 });
  }
  const admin = await requireAdminUser();
  if (!admin) {
    return jsonNoStore({ error: 'Unauthorized.' }, { status: 401 });
  }
  if (!isCmsWriteConfigured()) {
    return jsonNoStore(
      { error: 'No database is connected on Vercel yet. Attach Postgres (DATABASE_URL) in Vercel Storage or add Supabase env vars per ADMIN_SETUP.md.' },
      { status: 503 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonNoStore({ error: 'Invalid JSON.' }, { status: 400 });
  }

  const table = String(body?.table || '');
  const schema = SECTION_SCHEMA_MAP[table];
  if (!schema) {
    return jsonNoStore({ error: 'Unsupported section table.' }, { status: 400 });
  }

  try {
    if (body.action === 'reorder') {
      const ids = Array.isArray(body.orderedIds) ? body.orderedIds.map(String) : [];
      if (!ids.length) return jsonNoStore({ error: 'orderedIds array is required.' }, { status: 400 });
      await batchReorderRows(table, ids);
      await logAudit(admin.email, table, 'reorder', ids.join(','), `Reordered ${ids.length} items in ${table}`);
      revalidateCmsSection(table);
      return jsonNoStore({ ok: true }, withRefreshedCookies(admin));
    }

    if (body.action === 'togglePublish') {
      if (!body.id) return jsonNoStore({ error: 'Record id is required.' }, { status: 400 });
      if (SINGLETON_TABLES.has(table) && body.published === false) {
        return jsonNoStore({ error: 'Required singleton section cannot be unpublished.' }, { status: 400 });
      }
      const updated = await updateRow(table, body.id, { published: Boolean(body.published) });
      await logAudit(
        admin.email,
        table,
        Boolean(body.published) ? 'publish' : 'unpublish',
        body.id,
        `Marked ${table} row ${Boolean(body.published) ? 'published' : 'draft'}`
      );
      revalidateCmsSection(table);
      return jsonNoStore({ ok: true, row: updated }, withRefreshedCookies(admin));
    }

    if (table === 'contact_inquiries' && body.action === 'markRead') {
      const updated = await updateRow('contact_inquiries', body.id, { is_read: Boolean(body.is_read) });
      return jsonNoStore({ ok: true, row: updated }, withRefreshedCookies(admin));
    }

    if (!body.id) return jsonNoStore({ error: 'Record id is required.' }, { status: 400 });
    const parsed = schema.safeParse(body.data);
    if (!parsed.success) {
      return jsonNoStore(
        { error: 'Validation failed.', fieldErrors: formatZodErrors(parsed.error) },
        { status: 400 }
      );
    }

    if (SINGLETON_TABLES.has(table) && parsed.data.published === false) {
      return jsonNoStore({ error: 'Required singleton section must stay published.' }, { status: 400 });
    }

    const updatePayload = { ...parsed.data };
    delete updatePayload.id;
    const row = await updateRow(table, body.id, updatePayload);
    await logAudit(admin.email, table, 'update', body.id, `Updated item in ${table}`);
    revalidateCmsSection(table);
    return jsonNoStore({ ok: true, row }, withRefreshedCookies(admin));
  } catch (err) {
    return jsonNoStore({ error: err?.message || 'Update failed.' }, { status: 500 });
  }
}

export async function DELETE(request) {
  if (!verifyCsrfOrigin(request)) {
    return jsonNoStore({ error: 'Invalid request origin.' }, { status: 403 });
  }
  const admin = await requireAdminUser();
  if (!admin) {
    return jsonNoStore({ error: 'Unauthorized.' }, { status: 401 });
  }
  if (!isCmsWriteConfigured()) {
    return jsonNoStore(
      { error: 'No database is connected on Vercel yet. Attach Postgres (DATABASE_URL) in Vercel Storage or add Supabase env vars per ADMIN_SETUP.md.' },
      { status: 503 }
    );
  }

  const { searchParams } = new URL(request.url);
  const table = String(searchParams.get('table') || '');
  const id = String(searchParams.get('id') || '');
  const force = searchParams.get('force') === '1';

  if (!SECTION_SCHEMA_MAP[table] || !id) {
    return jsonNoStore({ error: 'Valid table and id parameters required.' }, { status: 400 });
  }

  const rows = await selectRows(table, { onlyPublished: false, useServiceRole: true });
  if (SINGLETON_TABLES.has(table) || (rows.length <= 1 && ['hero_section', 'about_section', 'contact_section', 'site_settings'].includes(table))) {
    return jsonNoStore({ error: 'Cannot delete a required singleton item.' }, { status: 400 });
  }

  // Soft safeguard: check if another section links to this work project or pathway
  if (!force && table === 'work_projects') {
    const target = rows.find((r) => r.id === id);
    if (target?.featured) {
      return jsonNoStore(
        {
          warning: true,
          message: `"${target.title}" is featured on the homepage Work section. Delete anyway?`
        },
        { status: 409 }
      );
    }
  }

  try {
    await deleteRow(table, id);
    await logAudit(admin.email, table, 'delete', id, `Deleted item from ${table}`);
    revalidateCmsSection(table);
    return jsonNoStore({ ok: true }, withRefreshedCookies(admin));
  } catch (err) {
    return jsonNoStore({ error: err?.message || 'Delete failed.' }, { status: 500 });
  }
}
