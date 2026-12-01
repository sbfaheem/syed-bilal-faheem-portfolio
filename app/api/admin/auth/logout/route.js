import { cookies } from 'next/headers';
import {
  ACCESS_COOKIE,
  buildClearAuthCookieHeaders,
  jsonNoStore,
  verifyCsrfOrigin
} from '../../../../../lib/auth';
import { authSignOut } from '../../../../../lib/supabase';

export async function POST(request) {
  if (!verifyCsrfOrigin(request)) {
    return jsonNoStore({ error: 'Invalid request origin.' }, { status: 403 });
  }
  const cookieStore = await cookies();
  const token = cookieStore.get(ACCESS_COOKIE)?.value;
  await authSignOut(token);

  const headers = new Headers();
  for (const cookie of buildClearAuthCookieHeaders()) {
    headers.append('Set-Cookie', cookie);
  }
  return jsonNoStore({ ok: true }, { headers });
}
