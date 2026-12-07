import type { APIRoute } from 'astro';
import { GAMES, players } from '../data/games';
import { LISTS } from '../data/lists';
import { RULES } from '../data/types';
import { SITE_NAME, SITE_SUMMARY } from '../lib/site';

export const GET: APIRoute = ({ site }) => {
  const u = (p: string) => new URL(p, site).href;
  const body = [
    `# ${SITE_NAME}`,
    '',
    `> ${SITE_SUMMARY}`,
    '',
    '## Tools',
    `- [Game finder](${u('/')}): players, indoors or outdoors, youngest age, time, rules and gear in; three games with reasons out. Query string: p (players), w (in|out|both), a (youngest age), t (minutes), r (1-3), h (any|deck|nothing).`,
    '',
    '## Lists',
    ...LISTS.map((l) => `- [${l.h1}](${u(`/${l.slug}/`)}): ${l.description}`),
    '',
    '## Games',
    ...GAMES.map((g) => `- [${g.name}](${u(`/games/${g.slug}/`)}): ${players(g)}, ${g.time} min, ages ${g.age}+, ${RULES[g.rules].toLowerCase()}. ${g.pitch}`),
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
