import {
  checkRateLimit,
  getClientIp,
  jsonNoStore,
  verifyCsrfOrigin
} from '../../../lib/auth';
import { insertRow, isSupabaseAdminConfigured } from '../../../lib/supabase';
import { contactInquiryInputSchema, formatZodErrors } from '../../../lib/validation';

export async function POST(request) {
  if (!verifyCsrfOrigin(request)) {
    return jsonNoStore({ error: 'Invalid request origin.' }, { status: 403 });
  }
  const ip = getClientIp(request);
  const limit = checkRateLimit(`contact-submit:${ip}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) {
    return jsonNoStore(
      { error: `Too many requests. Please wait ${limit.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonNoStore({ error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = contactInquiryInputSchema.safeParse(body);
  if (!parsed.success) {
    return jsonNoStore(
      { error: 'Validation failed.', fieldErrors: formatZodErrors(parsed.error) },
      { status: 400 }
    );
  }

  if (isSupabaseAdminConfigured()) {
    await insertRow('contact_inquiries', {
      ...parsed.data,
      is_read: false,
      order_index: 0,
      published: true
    });
  }

  return jsonNoStore({ ok: true });
}
