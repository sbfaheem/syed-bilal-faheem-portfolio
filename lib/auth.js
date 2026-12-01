import 'server-only';
import { cookies } from 'next/headers';
import { authGetUser, authRefreshSession, isSupabasePublicConfigured } from './supabase';

export const ACCESS_COOKIE = 'sb_admin_access';
export const REFRESH_COOKIE = 'sb_admin_refresh';

const ACCESS_TTL_SECONDS = 60 * 60;
const REFRESH_TTL_SECONDS = 60 * 60 * 24 * 7;

// In-memory sliding-window rate limiter per IP for auth endpoints
const rateBucket = new Map();

export function checkRateLimit(key, maxAttempts = 8, windowMs = 15 * 60 * 1000) {
  const now = Date.now();
  const entry = rateBucket.get(key);
  if (!entry || entry.resetAt <= now) {
    rateBucket.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: maxAttempts - 1, retryAfterSec: 0 };
  }
  if (entry.count >= maxAttempts) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000))
    };
  }
  entry.count += 1;
  return { allowed: true, remaining: maxAttempts - entry.count, retryAfterSec: 0 };
}

export function getClientIp(request) {
  const forwarded = request.headers.get('x-forwarded-for') || '';
  return forwarded.split(',')[0].trim() || request.headers.get('x-real-ip') || 'local';
}

export function getAdminAllowlist() {
  const raw = String(process.env.ADMIN_EMAILS || '').trim();
  if (!raw) return [];
  return raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAllowlistedAdminEmail(email) {
  const normalized = String(email || '').trim().toLowerCase();
  if (!normalized) return false;
  const allowlist = getAdminAllowlist();
  if (!allowlist.length) return false;
  return allowlist.includes(normalized);
}

export function verifyCsrfOrigin(request) {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (!origin) return true; // Same-origin curl/server tests without Origin header
  try {
    const originHost = new URL(origin).host;
    return Boolean(host && originHost === host);
  } catch {
    return false;
  }
}

export function buildAuthCookieHeaders(accessToken, refreshToken) {
  const isProd = process.env.NODE_ENV === 'production';
  const secureFlag = isProd ? '; Secure' : '';
  const list = [
    `${ACCESS_COOKIE}=${encodeURIComponent(accessToken)}; Path=/; HttpOnly${secureFlag}; SameSite=Lax; Max-Age=${ACCESS_TTL_SECONDS}`
  ];
  if (refreshToken) {
    list.push(
      `${REFRESH_COOKIE}=${encodeURIComponent(refreshToken)}; Path=/; HttpOnly${secureFlag}; SameSite=Lax; Max-Age=${REFRESH_TTL_SECONDS}`
    );
  }
  return list;
}

export function buildClearAuthCookieHeaders() {
  const isProd = process.env.NODE_ENV === 'production';
  const secureFlag = isProd ? '; Secure' : '';
  return [
    `${ACCESS_COOKIE}=; Path=/; HttpOnly${secureFlag}; SameSite=Lax; Max-Age=0`,
    `${REFRESH_COOKIE}=; Path=/; HttpOnly${secureFlag}; SameSite=Lax; Max-Age=0`
  ];
}

export async function requireAdminUser() {
  if (!isSupabasePublicConfigured()) {
    return null;
  }
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_COOKIE)?.value;
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value;
  if (!accessToken && !refreshToken) return null;

  let user = null;
  let refreshedSession = null;

  if (accessToken) {
    try {
      user = await authGetUser(accessToken);
    } catch {
      user = null;
    }
  }

  if (!user && refreshToken) {
    try {
      refreshedSession = await authRefreshSession(refreshToken);
      if (refreshedSession?.user) user = refreshedSession.user;
    } catch {
      user = null;
    }
  }

  if (!user?.email || !isAllowlistedAdminEmail(user.email)) {
    return null;
  }

  return {
    id: user.id,
    email: String(user.email).toLowerCase(),
    accessToken: refreshedSession?.access_token || accessToken,
    refreshToken: refreshedSession?.refresh_token || refreshToken,
    refreshed: Boolean(refreshedSession)
  };
}

export function jsonNoStore(body, init = {}) {
  const headers = new Headers(init.headers || {});
  headers.set('Cache-Control', 'no-store');
  headers.set('X-Content-Type-Options', 'nosniff');
  return Response.json(body, { ...init, headers });
}
