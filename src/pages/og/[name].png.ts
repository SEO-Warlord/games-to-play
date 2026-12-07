import type { APIRoute } from 'astro';
import { GAMES, players } from '../../data/games';
import { LISTS } from '../../data/lists';
import type { Kind } from '../../data/types';
import { RULES } from '../../data/types';
import { card, renderPng } from '../../lib/og';

type Props = { title: string; blurb: string; facts?: string; kinds: Kind[] };
export function getStaticPaths() {
  return [
    { params: { name: 'home' }, props: { title: 'What should we play tonight?', blurb: 'Players, place, time and age in. Three games out, with the reasons each one fits.', facts: `${GAMES.length} games · free · no sign-up`, kinds: ['board', 'card', 'outdoor'] } },
    ...LISTS.map((l) => {
      const games = GAMES.filter(l.test);
      const kinds = [...new Set(games.map((g) => g.kind))];
      return { params: { name: `list-${l.slug}` }, props: { title: l.h1, blurb: l.description.split('. ')[0] + '.', facts: `${games.length} games`, kinds } };
    }),
    ...GAMES.map((g) => ({ params: { name: `game-${g.slug}` }, props: { title: g.name, blurb: g.pitch, facts: `${players(g)} · ${g.time} min · ${g.age}+ · ${RULES[g.rules]}`, kinds: [g.kind] } })),
  ];
}
export const GET: APIRoute = async ({ props }) =>
  new Response(new Uint8Array(await renderPng(card(props as Props))), { headers: { 'Content-Type': 'image/png' } });
