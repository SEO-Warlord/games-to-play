import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Canonical site URL, used for the sitemap, robots.txt, canonical links and OG images.
// Production builds always use the real address (SITE_URL can override it); preview builds use their own URL.
const PROD = 'https://games-to-play.100tinysites.com';
const site =
  process.env.SITE_URL ??
  (process.env.VERCEL_ENV === 'production' ? PROD : process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : process.env.CI ? PROD : 'http://localhost:4321');

export default defineConfig({
  site,
  trailingSlash: 'always',
  integrations: [sitemap({ filter: (page) => !page.includes('/404') && !page.includes('/shelf/') })],
});
