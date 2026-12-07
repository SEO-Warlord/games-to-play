// Build-time Open Graph images: satori (layout → SVG) + resvg (SVG → PNG). Same approach as the sister sites.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { Resvg } from '@resvg/resvg-js';
import satori from 'satori';
import type { Kind } from '../data/types';
import { KINDS } from '../data/types';
import { KIND_PATHS } from './icons';
import { SITE_HOST, SITE_NAME } from './site';

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;
const C = { ink: '#1c1f33', ground: '#f3f1ec', muted: '#4a4b57', accent: '#e0532a', coffee: '#ffdd00' };

const require = createRequire(import.meta.url);
const font = (pkg: string, file: string) => readFileSync(require.resolve(`${pkg}/files/${file}`));
let fonts: Parameters<typeof satori>[1]['fonts'] | undefined;
function loadFonts() {
  fonts ??= [
    { name: 'Inter', data: font('@fontsource/inter', 'inter-latin-400-normal.woff'), weight: 400, style: 'normal' },
    { name: 'Inter', data: font('@fontsource/inter', 'inter-latin-600-normal.woff'), weight: 600, style: 'normal' },
    { name: 'Grotesk', data: font('@fontsource/space-grotesk', 'space-grotesk-latin-700-normal.woff'), weight: 700, style: 'normal' },
  ];
  return fonts;
}

type El = { type: string; props: Record<string, unknown> };
type Child = El | string | number | null | false;
function h(type: string, style: Record<string, unknown>, ...children: Child[]): El {
  const kids = children.filter((c) => c !== null && c !== false) as (El | string | number)[];
  return { type, props: { style: { display: 'flex', ...style }, children: kids.length === 1 ? kids[0] : kids } };
}

/** A kind's glyph on a coloured tile, as an inline SVG image. */
function tile(kind: Kind, size: number, rotate = 0): El {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="${KINDS[kind].color}"/><g transform="translate(22 22) scale(1.75)" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${KIND_PATHS[kind].replace(/currentColor/g, '#fff')}</g></svg>`;
  const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  return { type: 'img', props: { src, width: size, height: size, style: { width: size, height: size, transform: `rotate(${rotate}deg)` } } };
}

export function card(o: { title: string; blurb: string; facts?: string; kinds: Kind[] }): El {
  const [a, b, c] = [o.kinds[0], o.kinds[1] ?? o.kinds[0], o.kinds[2] ?? o.kinds[0]];
  return h('div', { width: OG_WIDTH, height: OG_HEIGHT, background: C.ground, color: C.ink, fontFamily: 'Inter', position: 'relative' },
    h('div', { position: 'absolute', top: 0, left: 0, right: 0, height: 96, background: C.ink, alignItems: 'center', paddingLeft: 72, fontFamily: 'Grotesk', fontSize: 34, color: '#fff' }, SITE_NAME),
    h('div', { position: 'absolute', top: 150, left: 72, width: 740, flexDirection: 'column', gap: 22 },
      h('div', { fontFamily: 'Grotesk', fontSize: o.title.length > 38 ? 58 : 70, lineHeight: 1.04 }, o.title),
      h('div', { fontSize: 30, color: C.muted, lineHeight: 1.3 }, o.blurb),
      o.facts ? h('div', { fontSize: 26, fontWeight: 600, color: '#fff', background: C.accent, padding: '8px 20px', borderRadius: 999, alignSelf: 'flex-start' }, o.facts) : null),
    h('div', { position: 'absolute', left: 72, bottom: 46, fontSize: 24, color: C.muted, fontWeight: 600 }, SITE_HOST),
    h('div', { position: 'absolute', right: 120, top: 150 }, tile(a, 200, -8)),
    h('div', { position: 'absolute', right: 70, top: 330 }, tile(b, 150, 10)),
    h('div', { position: 'absolute', right: 250, top: 380 }, tile(c, 120, -4)),
  );
}

export async function renderPng(el: El): Promise<Buffer> {
  const svg = await satori(el as never, { width: OG_WIDTH, height: OG_HEIGHT, fonts: loadFonts() });
  return new Resvg(svg, { fitTo: { mode: 'width', value: OG_WIDTH } }).render().asPng();
}
