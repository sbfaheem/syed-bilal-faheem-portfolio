import { getPublishedPortfolioContent } from '../../../lib/content';

export const revalidate = 3600;

export async function GET() {
  const data = await getPublishedPortfolioContent();
  return Response.json(data, {
    headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600' }
  });
}
