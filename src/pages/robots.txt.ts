import type { APIRoute } from 'astro';

// Content Signals (https://contentsignals.org): allow search and AI answers/citations, refuse model training.
export const GET: APIRoute = ({ site }) => {
  const body = `# Games to Play: board, card, party and outdoor games picked for your group
# Content-Signal: search = search results; ai-input = AI answers and citations; ai-train = model training.
User-agent: *
Content-Signal: search=yes, ai-input=yes, ai-train=no
Allow: /
Disallow: /shelf/

Sitemap: ${new URL('sitemap-index.xml', site)}
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
