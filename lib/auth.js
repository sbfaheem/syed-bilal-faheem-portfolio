import 'server-only';
import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { authGetUser, authRefreshSession, isSupabasePublicConfigured } from './supabase';

export const ACCESS_COOKIE = 'sb_admin_access';
export const REFRESH_COOKIE = 'sb_admin_refresh';
export const LOCAL_ADMIN_COOKIE = 'sb_local_admin';

const ACCESS_TTL_SECONDS = 60 * 60;
const REFRESH_TTL_SECONDS = 60 * 60 * 24 * 7;
const LOCAL_ADMIN_TTL_SECONDS = 60 * 60 * 12;

// Salted scrypt hash for local admin credential (plaintext is never stored in source)
const DEFAULT_ADMIN_PASSWORD_HASH =
  '827a078da0a16067c5900f0f792b74d5:7da2c7fbc82f684b0fa89d80d8b2b0b7d4caf19d40cdd60caa8e82aa255759ba1aa87041a7b118345262fd5d9d0a1a4476100e4043adcc9c3304e4c06cd4b1e2';

export function getConfiguredAdminUsername() {
  return String(process.env.ADMIN_USERNAME || 'Admin').trim();
}

function getSessionSigningSecret() {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    crypto.createHash('sha256').update(DEFAULT_ADMIN_PASSWORD_HASH).digest('hex')
  );
}

export function verifyLocalAdminCredentials(identifier, password) {
  const expectedUser = getConfiguredAdminUsername().toLowerCase();
  const givenUser = String(identifier || '').trim().toLowerCase();
  if (!givenUser || givenUser !== expectedUser) return false;

  const storedHash = String(process.env.ADMIN_PASSWORD_HASH || DEFAULT_ADMIN_PASSWORD_HASH).trim();
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex || typeof password !== 'string') return false;

  const expectedKey = Buffer.from(keyHex, 'hex');
  const derivedKey = crypto.scryptSync(password, salt, expectedKey.length);
  if (derivedKey.length !== expectedKey.length) return false;
  return crypto.timingSafeEqual(derivedKey, expectedKey);
}

export function createLocalAdminSessionToken(username) {
  const payload = Buffer.from(
    JSON.stringify({
      sub: 'local-admin',
      username,
      exp: Date.now() + LOCAL_ADMIN_TTL_SECONDS * 1000
    }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSigningSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyLocalAdminSessionToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payloadB64, sigB64] = token.split('.');
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto.createHmac('sha256', getSessionSigningSecret()).update(payloadB64).digest('base64url');
  const a = Buffer.from(sigB64, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!parsed?.username || typeof parsed.exp !== 'number' || parsed.exp <= Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function buildLocalAdminCookieHeader(username) {
  const isProd = process.env.NODE_ENV === 'production';
  const secureFlag = isProd ? '; Secure' : '';
  const token = createLocalAdminSessionToken(username);
  return `${LOCAL_ADMIN_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly${secureFlag}; SameSite=Lax; Max-Age=${LOCAL_ADMIN_TTL_SECONDS}`;
}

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
    `${REFRESH_COOKIE}=; Path=/; HttpOnly${secureFlag}; SameSite=Lax; Max-Age=0`,
    `${LOCAL_ADMIN_COOKIE}=; Path=/; HttpOnly${secureFlag}; SameSite=Lax; Max-Age=0`
  ];
}

export async function requireAdminUser() {
  const cookieStore = await cookies();
  const localToken = cookieStore.get(LOCAL_ADMIN_COOKIE)?.value;
  if (localToken) {
    const localSession = verifyLocalAdminSessionToken(decodeURIComponent(localToken));
    if (localSession) {
      return {
        id: localSession.sub,
        email: localSession.username,
        mode: 'local',
        refreshed: false
      };
    }
  }

  if (!isSupabasePublicConfigured()) {
    return null;
  }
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
