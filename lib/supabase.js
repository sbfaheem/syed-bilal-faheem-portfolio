import 'server-only';
import { put as blobPut, del as blobDel } from '@vercel/blob';
import {
  isPostgresConfigured,
  pgBatchReorderRows,
  pgDeleteRow,
  pgInsertRow,
  pgSelectRows,
  pgUpdateRow
} from './postgres-cms';

const MEDIA_BUCKET = 'portfolio-media';

export function getSupabaseConfig() {
  const url = String(process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const anonKey = String(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  const serviceKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  return { url, anonKey, serviceKey };
}

export function isSupabasePublicConfigured() {
  const { url, anonKey } = getSupabaseConfig();
  return Boolean(url && anonKey);
}

export function isSupabaseAdminConfigured() {
  const { url, serviceKey } = getSupabaseConfig();
  return Boolean(url && serviceKey);
}

export function isCmsReadConfigured() {
  return isSupabasePublicConfigured() || isPostgresConfigured();
}

export function isCmsWriteConfigured() {
  return isSupabaseAdminConfigured() || isPostgresConfigured();
}

export function isMediaStorageConfigured() {
  return isSupabaseAdminConfigured() || Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export function getActiveCmsBackend() {
  if (isSupabaseAdminConfigured()) return 'supabase';
  if (isPostgresConfigured()) return 'postgres';
  return 'fallback';
}

async function supabaseFetch(path, options = {}, useServiceRole = false) {
  if (typeof window !== 'undefined') {
    throw new Error('Supabase server client cannot run in the browser.');
  }
  const { url, anonKey, serviceKey } = getSupabaseConfig();
  const apiKey = useServiceRole ? serviceKey : anonKey;
  if (!url || !apiKey) {
    throw new Error('Supabase environment variables are not configured.');
  }

  const headers = new Headers(options.headers || {});
  headers.set('apikey', apiKey);
  if (!headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${useServiceRole ? serviceKey : options.bearerToken || apiKey}`);
  }
  if (!headers.has('Content-Type') && options.body && !(options.body instanceof Uint8Array)) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${url}${path}`, {
    ...options,
    headers,
    cache: 'no-store'
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => '');
    let message = errBody || `Supabase error (${response.status})`;
    try {
      const parsed = JSON.parse(errBody);
      message = parsed.msg || parsed.message || parsed.error_description || parsed.error || message;
    } catch {}
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  if (response.status === 204) return null;
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

export async function selectRows(table, { onlyPublished = true, bearerToken = null, useServiceRole = false } = {}) {
  const canUseSupabase = useServiceRole ? isSupabaseAdminConfigured() : isSupabasePublicConfigured();
  if (!canUseSupabase && isPostgresConfigured()) {
    return pgSelectRows(table, { onlyPublished });
  }
  const filters = ['select=*', 'order=order_index.asc,created_at.asc'];
  if (onlyPublished) filters.push('published=eq.true');
  return supabaseFetch(
    `/rest/v1/${encodeURIComponent(table)}?${filters.join('&')}`,
    { method: 'GET', bearerToken },
    useServiceRole
  );
}

export async function insertRow(table, payload) {
  if (!isSupabaseAdminConfigured() && isPostgresConfigured()) {
    return pgInsertRow(table, payload);
  }
  const rows = await supabaseFetch(
    `/rest/v1/${encodeURIComponent(table)}`,
    {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(payload)
    },
    true
  );
  return Array.isArray(rows) ? rows[0] : rows;
}

export async function updateRow(table, id, payload) {
  if (!isSupabaseAdminConfigured() && isPostgresConfigured()) {
    return pgUpdateRow(table, id, payload);
  }
  const rows = await supabaseFetch(
    `/rest/v1/${encodeURIComponent(table)}?id=eq.${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(payload)
    },
    true
  );
  return Array.isArray(rows) ? rows[0] : rows;
}

export async function deleteRow(table, id) {
  if (!isSupabaseAdminConfigured() && isPostgresConfigured()) {
    return pgDeleteRow(table, id);
  }
  await supabaseFetch(
    `/rest/v1/${encodeURIComponent(table)}?id=eq.${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    true
  );
  return true;
}

export async function batchReorderRows(table, orderedIds) {
  if (!isSupabaseAdminConfigured() && isPostgresConfigured()) {
    return pgBatchReorderRows(table, orderedIds);
  }
  await Promise.all(
    orderedIds.map((id, index) =>
      updateRow(table, id, { order_index: index })
    )
  );
}

export async function upsertAllowlistEmails(emails) {
  if (!emails.length) return;
  for (let i = 0; i < emails.length; i += 1) {
    await supabaseFetch(
      `/rest/v1/admin_allowlist?on_conflict=email`,
      {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({ email: emails[i], order_index: i, published: true })
      },
      true
    );
  }
}

export async function authSignInWithPassword(email, password) {
  const { url, anonKey } = getSupabaseConfig();
  if (!url || !anonKey) throw new Error('Supabase Auth is not configured.');
  return supabaseFetch('/auth/v1/token?grant_type=password', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
}

export async function authSendMagicLink(email, redirectTo) {
  const { url, anonKey } = getSupabaseConfig();
  if (!url || !anonKey) throw new Error('Supabase Auth is not configured.');
  return supabaseFetch('/auth/v1/otp', {
    method: 'POST',
    body: JSON.stringify({
      email,
      create_user: false,
      ...(redirectTo ? { email_redirect_to: redirectTo } : {})
    })
  });
}

export async function authRefreshSession(refreshToken) {
  return supabaseFetch('/auth/v1/token?grant_type=refresh_token', {
    method: 'POST',
    body: JSON.stringify({ refresh_token: refreshToken })
  });
}

export async function authGetUser(accessToken) {
  return supabaseFetch('/auth/v1/user', {
    method: 'GET',
    bearerToken: accessToken
  });
}

export async function authSignOut(accessToken) {
  if (!accessToken) return;
  try {
    await supabaseFetch('/auth/v1/logout', { method: 'POST', bearerToken: accessToken });
  } catch {
    // Clear local session cookies regardless
  }
}

export async function uploadMediaObject(objectPath, bytes, contentType) {
  const { url, serviceKey } = getSupabaseConfig();
  const cleanPath = objectPath.replace(/^\/+/, '');
  if (!url || !serviceKey) {
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await blobPut(cleanPath, Buffer.from(bytes), {
        access: 'public',
        contentType,
        addRandomSuffix: false
      });
      return blob.url;
    }
    throw new Error('Media storage is not configured (set Supabase keys or BLOB_READ_WRITE_TOKEN).');
  }

  const res = await fetch(`${url}/storage/v1/object/${MEDIA_BUCKET}/${cleanPath}`, {
    method: 'POST',
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': contentType,
      'x-upsert': 'true',
      'Cache-Control': '3600'
    },
    body: bytes
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(errText || `Storage upload failed (${res.status})`);
  }

  return `${url}/storage/v1/object/public/${MEDIA_BUCKET}/${cleanPath}`;
}

export async function deleteMediaObject(objectPath) {
  const { url, serviceKey } = getSupabaseConfig();
  if (!url || !serviceKey) {
    if (process.env.BLOB_READ_WRITE_TOKEN && objectPath.startsWith('http')) {
      await blobDel(objectPath).catch(() => {});
    }
    return;
  }
  const cleanPath = objectPath.replace(/^\/+/, '');
  await fetch(`${url}/storage/v1/object/${MEDIA_BUCKET}/${cleanPath}`, {
    method: 'DELETE',
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`
    }
  });
}
