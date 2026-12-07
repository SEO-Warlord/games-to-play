// Browser-side twin of PickCard.astro. Builds the card with DOM calls (no innerHTML for data).
import type { Pick } from './finder';
import { KINDS, RULES } from '../data/types';
import { players } from '../data/games';
import { ALERT, CHECK, KIND_PATHS } from './icons';

const NS = 'http://www.w3.org/2000/svg';
function svg(inner: string, size: number, viewBox: string, attrs: Record<string, string>): SVGSVGElement {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('width', String(size));
  s.setAttribute('height', String(size));
  s.setAttribute('viewBox', viewBox);
  s.setAttribute('aria-hidden', 'true');
  s.setAttribute('fill', 'none');
  for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v);
  s.innerHTML = inner; // constant icon markup from icons.ts, never user data
  return s;
}
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

export function pickCard(pick: Pick, rank: number): HTMLLIElement {
  const g = pick.game;
  const li = el('li', 'pick');
  const top = el('div', 'pick-top');
  top.style.background = KINDS[g.kind].color;
  top.append(el('span', 'pick-label', `Pick ${rank} · ${KINDS[g.kind].label}`));
  top.append(svg(KIND_PATHS[g.kind], 52, '0 0 32 32', { stroke: 'currentColor', 'stroke-width': '2.2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  const body = el('div', 'pick-body');
  const h3 = el('h3');
  const a = el('a', undefined, g.name);
  a.href = `/games/${g.slug}/`;
  h3.append(a);
  const p = el('p', undefined, g.pitch);
  p.style.cssText = 'margin-top:6px;font-size:15px';
  body.append(h3, el('span', 'meta', `${players(g)} · ${g.time} min · ${g.age}+ · ${RULES[g.rules]}`), p);
  const why = el('div', 'why');
  why.append(el('span', 'eyebrow', 'Why it fits'));
  const ul = el('ul');
  for (const w of pick.why) {
    const item = el('li');
    item.append(svg(CHECK, 18, '0 0 24 24', { stroke: 'currentColor', 'stroke-width': '3', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }), el('span', undefined, w));
    ul.append(item);
  }
  why.append(ul);
  if (pick.warn) {
    const warn = el('p', 'warn');
    warn.append(svg(ALERT, 18, '0 0 24 24', { stroke: '#b5530b', 'stroke-width': '2.6', 'stroke-linecap': 'round' }), el('span', undefined, pick.warn));
    why.append(warn);
  }
  const foot = el('a', 'pick-foot', `How to play ${g.name}`);
  foot.href = `/games/${g.slug}/`;
  const arrow = el('span', undefined, '→');
  arrow.setAttribute('aria-hidden', 'true');
  foot.append(arrow);
  li.append(top, body, why, foot);
  return li;
}

export function alsoRow(pick: Pick): HTMLLIElement {
  const g = pick.game;
  const li = el('li');
  const a = el('a', 'row-link');
  a.href = `/games/${g.slug}/`;
  a.append(el('strong', undefined, g.name), el('span', undefined, `${players(g)} · ${g.time} min`));
  li.append(a);
  return li;
}
