import { z } from 'zod';
import {
  buildAuthCookieHeaders,
  buildLocalAdminCookieHeader,
  checkRateLimit,
  getClientIp,
  getConfiguredAdminUsername,
  isAllowlistedAdminEmail,
  jsonNoStore,
  verifyCsrfOrigin,
  verifyLocalAdminCredentials
} from '../../../../../lib/auth';
import {
  authGetUser,
  authSendMagicLink,
  authSignInWithPassword,
  isSupabasePublicConfigured
} from '../../../../../lib/supabase';

const loginSchema = z.discriminatedUnion('mode', [
  z.object({
    mode: z.literal('password'),
    identifier: z.string().trim().min(1).optional(),
    email: z.string().trim().min(1).optional(),
    password: z.string().min(6, 'Password must be at least 6 characters')
  }),
  z.object({
    mode: z.literal('magic'),
    email: z.string().trim().email('Valid email is required'),
    redirectTo: z.string().optional()
  }),
  z.object({
    mode: z.literal('exchange'),
    accessToken: z.string().min(10),
    refreshToken: z.string().optional().default('')
  })
]);

export async function POST(request) {
  if (!verifyCsrfOrigin(request)) {
    return jsonNoStore({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`admin-login:${ip}`, 8, 15 * 60 * 1000);
  if (!limit.allowed) {
    return jsonNoStore(
      { error: `Too many sign-in attempts. Try again in ${limit.retryAfterSec}s.` },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonNoStore({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return jsonNoStore({ error: parsed.error.issues[0]?.message || 'Invalid credentials.' }, { status: 400 });
  }

  const payload = parsed.data;

  try {
    if (payload.mode === 'password') {
      const loginId = String(payload.identifier || payload.email || '').trim();
      if (!loginId) {
        return jsonNoStore({ error: 'Username or email is required.' }, { status: 400 });
      }

      // 1. Check local scrypt-verified Admin credential when matching username
      if (verifyLocalAdminCredentials(loginId, payload.password)) {
        const headers = new Headers();
        headers.append('Set-Cookie', buildLocalAdminCookieHeader(getConfiguredAdminUsername()));
        return jsonNoStore({ ok: true, email: getConfiguredAdminUsername() }, { headers });
      }

      if (!loginId.includes('@')) {
        return jsonNoStore({ error: 'Invalid username or password.' }, { status: 401 });
      }

      const emailParsed = z.string().email('Valid email is required').safeParse(loginId);
      if (!emailParsed.success) {
        return jsonNoStore({ error: 'Valid email is required.' }, { status: 400 });
      }

      if (!isSupabasePublicConfigured()) {
        return jsonNoStore(
          { error: 'Supabase Auth environment variables are not configured yet. Sign in with Username "Admin" or follow ADMIN_SETUP.md.' },
          { status: 503 }
        );
      }
      if (!isAllowlistedAdminEmail(emailParsed.data)) {
        return jsonNoStore({ error: 'This email is not authorized for /admin access.' }, { status: 403 });
      }

      const session = await authSignInWithPassword(emailParsed.data, payload.password);
      if (!session?.access_token || !session?.user?.email) {
        return jsonNoStore({ error: 'Invalid email or password.' }, { status: 401 });
      }
      if (!isAllowlistedAdminEmail(session.user.email)) {
        return jsonNoStore({ error: 'This account is not in ADMIN_EMAILS.' }, { status: 403 });
      }

      const headers = new Headers();
      for (const cookie of buildAuthCookieHeaders(session.access_token, session.refresh_token)) {
        headers.append('Set-Cookie', cookie);
      }
      return jsonNoStore({ ok: true, email: session.user.email }, { headers });
    }

    if (!isSupabasePublicConfigured()) {
      return jsonNoStore(
        { error: 'Supabase Auth environment variables are not configured yet for Magic Link. Use Password sign-in with Username "Admin".' },
        { status: 503 }
      );
    }

    if (payload.mode === 'exchange') {
      const user = await authGetUser(payload.accessToken);
      if (!user?.email || !isAllowlistedAdminEmail(user.email)) {
        return jsonNoStore({ error: 'Account is not in ADMIN_EMAILS.' }, { status: 403 });
      }
      const headers = new Headers();
      for (const cookie of buildAuthCookieHeaders(payload.accessToken, payload.refreshToken)) {
        headers.append('Set-Cookie', cookie);
      }
      return jsonNoStore({ ok: true, email: user.email }, { headers });
    }

    if (!isAllowlistedAdminEmail(payload.email)) {
      return jsonNoStore({ error: 'This email is not authorized for /admin access.' }, { status: 403 });
    }

    await authSendMagicLink(payload.email, payload.redirectTo);
    return jsonNoStore({ ok: true, sent: true });
  } catch (err) {
    const status = err?.status === 400 ? 401 : err?.status || 500;
    return jsonNoStore({ error: err?.message || 'Sign-in failed.' }, { status });
  }
}
