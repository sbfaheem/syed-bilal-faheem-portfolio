import { loadCmsState } from '../lib/cms-server';
import { defaultCollections } from '../lib/cms-defaults';
import { renderHomeFlagships } from '../lib/home-flagships';
import { readPublicPageBody } from '../lib/html-page';

export const dynamic = 'force-dynamic';

const homeMarkup = readPublicPageBody('home.html');

export default async function HomePage() {
  let cards;
  try {
    const cms = await loadCmsState();
    cards = renderHomeFlagships(cms.collections.projects);
  } catch (error) {
    console.warn('Unable to load CMS database; rendering default flagship projects', error?.message);
    cards = renderHomeFlagships(defaultCollections.projects);
  }
  return <div dangerouslySetInnerHTML={{ __html: homeMarkup.replace('<!-- HOME_FLAGSHIP_CARDS -->', cards) }} />;
}
