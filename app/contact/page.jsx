import { getPublishedPortfolioContent } from '../../lib/content';
import { readPublicPageBody } from '../../lib/html-page';
import { hydrateContactHtml } from '../../lib/subpage-hydrate';

export const revalidate = 3600;

export const metadata = {
  title: 'Let’s Talk — Syed Bilal Faheem',
  description: 'Contact Syed Bilal Faheem for software, data, AI solutions and video editing projects.'
};

const baseMarkup = readPublicPageBody('contact-page.html');

export default async function ContactPage() {
  const content = await getPublishedPortfolioContent();
  const markup = hydrateContactHtml(baseMarkup, content);
  return <div className="contact-page" dangerouslySetInnerHTML={{ __html: markup }} />;
}
