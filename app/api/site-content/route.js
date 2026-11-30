import { jsonResponse, loadCmsState } from '../../../lib/cms-server';
import { defaultCollections, defaultDocuments, defaultSettings } from '../../../lib/cms-defaults';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    if (!process.env.DATABASE_URL) {
      return jsonResponse({
        settings: defaultSettings,
        documents: defaultDocuments,
        collections: defaultCollections
      });
    }
    return jsonResponse(await loadCmsState());
  } catch (error) {
    return jsonResponse({ error: error instanceof Error ? error.message : 'Unable to load site content.' }, { status: 500 });
  }
}
