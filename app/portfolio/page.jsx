import { getPublishedPortfolioContent } from '../../lib/content';
import { readPublicPageBody } from '../../lib/html-page';
import { hydratePortfolioHtml } from '../../lib/subpage-hydrate';

export const revalidate = 3600;

export const metadata = {
  title: 'Portfolio — Syed Bilal Faheem',
  description: 'Enterprise web development, Power BI dashboards, AI applications and media production by Syed Bilal Faheem.'
};

const baseMarkup = readPublicPageBody('portfolio-page.html');

export default async function PortfolioPage() {
  const content = await getPublishedPortfolioContent();
  const markup = hydratePortfolioHtml(baseMarkup, content);
  return <div className="portfolio-page" dangerouslySetInnerHTML={{ __html: markup }} />;
}
