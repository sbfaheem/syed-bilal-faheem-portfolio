import { getPublishedPortfolioContent } from '../../lib/content';
import { readPublicPageBody } from '../../lib/html-page';
import { hydrateServicesHtml } from '../../lib/subpage-hydrate';

export const revalidate = 3600;

export const metadata = {
  title: 'Software, Data, AI & Video Services — Syed Bilal Faheem',
  description: 'Software, Data, AI Solutions and Video Editing services tailored to your scope.'
};

const baseMarkup = readPublicPageBody('services-page.html');

export default async function ServicesPage() {
  const content = await getPublishedPortfolioContent();
  const markup = hydrateServicesHtml(baseMarkup, content);
  return <div className="services-page" dangerouslySetInnerHTML={{ __html: markup }} />;
}
