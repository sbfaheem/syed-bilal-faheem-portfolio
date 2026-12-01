import { getActiveCmsBackend } from '../../lib/supabase';

export function GET() {
  return Response.json({
    status: 'ok',
    site: 'Syed Bilal Portfolio',
    cmsBackend: getActiveCmsBackend()
  });
}
