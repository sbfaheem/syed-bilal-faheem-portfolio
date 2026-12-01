import { getPublishedPortfolioContent } from '../../lib/content';
import { readPublicPageBody } from '../../lib/html-page';
import { hydrateAwardsHtml } from '../../lib/subpage-hydrate';

export const revalidate = 3600;

export const metadata = {
  title: 'Awards & Achievements — Syed Bilal Faheem',
  description: 'Awards, professional recognition and speaking achievements earned by Syed Bilal Faheem.'
};

const baseMarkup = readPublicPageBody('awards-page.html');

export default async function AwardsPage() {
  const content = await getPublishedPortfolioContent();
  const markup = hydrateAwardsHtml(baseMarkup, content);
  return <div className="awards-page" dangerouslySetInnerHTML={{ __html: markup }} />;
}
