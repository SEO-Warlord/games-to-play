// The game picker: hard filters (players, where, gear) then a score for time, age and rules.
// Shared by the server render and the browser, so it must stay free of Node and DOM APIs.
import type { Game } from '../data/types';
import { RULES } from '../data/types';

export type WhereChoice = 'in' | 'out' | 'any';
export type HaveChoice = 'any' | 'shelf' | 'deck' | 'nothing';

export interface Filters {
  players: number;
  where: WhereChoice;
  /** Youngest player's age bucket: 5, 8, 10, 13 or 18 (adults). */
  youngest: number;
  /** Minutes available: 15, 30, 60 or 120. */
  time: number;
  rules: 1 | 2 | 3;
  have: HaveChoice;
}

export const DEFAULTS: Filters = { players: 4, where: 'in', youngest: 10, time: 60, rules: 2, have: 'any' };

export const OPTIONS = {
  where: [['in', 'Indoors'], ['out', 'Outdoors'], ['any', 'Either']] as [WhereChoice, string][],
  youngest: [[5, 'Under 6'], [8, '6–9'], [10, '10–12'], [13, 'Teens'], [18, 'Adults']] as [number, string][],
  time: [[15, '15 min'], [30, '30 min'], [60, '1 hour'], [120, '2+ hours']] as [number, string][],
  rules: [[1, 'Simple'], [2, 'Some'], [3, 'Deep']] as [1 | 2 | 3, string][],
  have: [['any', 'Games we own or buy'], ['shelf', 'Games on my shelf'], ['deck', 'A deck of cards'], ['nothing', 'Nothing at all']] as [HaveChoice, string][],
};

const TIME_WORDS: Record<number, string> = { 15: '15 minutes', 30: 'half hour', 60: 'hour', 120: 'evening' };

export interface Pick {
  game: Game;
  score: number;
  why: string[];
  warn: string;
}

export function findGames(games: Game[], f: Filters, shelf: string[] = []): Pick[] {
  const out: Pick[] = [];
  for (const g of games) {
    if (f.players < g.min || f.players > g.max) continue;
    if (f.where !== 'any' && g.where !== 'both' && g.where !== f.where) continue;
    if (f.have === 'deck' && g.needs === 'own') continue;
    if (f.have === 'nothing' && g.needs !== 'nothing') continue;
    if (f.have === 'shelf' && g.needs === 'own' && !shelf.includes(g.slug)) continue;

    let score = 0;
    const why: string[] = [];
    let warn = '';
    if (f.have === 'shelf' && shelf.includes(g.slug)) why.push('On your shelf already');
    if (g.min === g.max) why.push(`Made for exactly ${g.min} ${g.min === 1 ? 'player' : 'players'}`);
    else if (g.best === f.players) { score += 1; why.push(`Best with ${g.best} players`); }
    else why.push(`Plays ${f.players} (${g.min}–${g.max} players)`);

    if (g.time <= f.time) { score += 2; why.push(`About ${g.time} min, fits your ${TIME_WORDS[f.time]}`); }
    else if (g.time <= f.time * 1.5) warn = `Runs about ${g.time} min, a little over your ${TIME_WORDS[f.time]}.`;
    else score -= 4;

    if (g.age <= f.youngest) { score += 2; why.push(f.youngest >= 18 ? `Box says ${g.age}+, so no problem for adults` : `Box says ${g.age}+, fine for your youngest`); }
    else if (g.age - f.youngest <= 2) { score -= 1; warn ||= `Box says ${g.age}+. Fine if your youngest has played games like it before.`; }
    else score -= 5;

    if (g.rules === f.rules) { score += 2; why.push(`${RULES[g.rules]} to learn, as you asked`); }
    else if (g.rules < f.rules) score += 1;
    else { score -= 2; warn ||= 'More rules than you asked for: allow 10 minutes to teach it.'; }

    if (g.needs === 'deck') why.push('Just a standard deck of cards');
    if (g.needs === 'nothing') why.push(g.gear ? `No gear beyond ${g.gear}` : 'Nothing to buy or set up');
    if (g.where === 'out' && f.where !== 'in') why.push('Made for a backyard, park or beach');
    if (g.coop) why.push('Everyone plays on one team');

    out.push({ game: g, score, why: why.slice(0, 3), warn });
  }
  out.sort((a, b) => b.score - a.score || a.game.name.localeCompare(b.game.name));
  return out;
}

/** Filters from a URL query (?p=4&w=in&a=10&t=60&r=2&h=any), falling back to the defaults. */
export function readFilters(q: URLSearchParams, base: Filters = DEFAULTS): Filters {
  const num = (k: string, ok: number[], d: number) => { const v = Number(q.get(k)); return ok.includes(v) ? v : d; };
  const p = Number(q.get('p'));
  const w = q.get('w') as WhereChoice;
  const h = q.get('h') as HaveChoice;
  return {
    players: Number.isInteger(p) && p >= 1 && p <= 30 ? p : base.players,
    where: ['in', 'out', 'any'].includes(w) ? w : base.where,
    youngest: num('a', [5, 8, 10, 13, 18], base.youngest),
    time: num('t', [15, 30, 60, 120], base.time),
    rules: num('r', [1, 2, 3], base.rules) as 1 | 2 | 3,
    have: ['any', 'shelf', 'deck', 'nothing'].includes(h) ? h : base.have,
  };
}

export function filterQuery(f: Partial<Filters>): string {
  const q = new URLSearchParams();
  if (f.players) q.set('p', String(f.players));
  if (f.where) q.set('w', f.where);
  if (f.youngest) q.set('a', String(f.youngest));
  if (f.time) q.set('t', String(f.time));
  if (f.rules) q.set('r', String(f.rules));
  if (f.have) q.set('h', f.have);
  return q.toString();
}

/** Three games that feel related, each with a short reason. */
export function similar(games: Game[], g: Game, n = 3): { game: Game; reason: string }[] {
  const scored = games
    .filter((o) => o.slug !== g.slug)
    .map((o) => {
      let s = 0;
      if (o.kind === g.kind) s += 3;
      if (o.style === g.style) s += 3;
      if (!!o.coop === !!g.coop) s += 1;
      const overlap = Math.min(o.max, g.max) - Math.max(o.min, g.min);
      if (overlap >= 0) s += 2;
      s -= Math.abs(o.rules - g.rules);
      s -= Math.abs(o.time - g.time) / 30;
      return { o, s };
    })
    .sort((a, b) => b.s - a.s)
    .slice(0, n);
  return scored.map(({ o }) => {
    const bits: string[] = [];
    if (o.coop && !g.coop) bits.push('co-operative, so nobody loses alone');
    else if (o.style === g.style) bits.push(`also ${o.style}`);
    if (o.time < g.time - 10) bits.push(`quicker at about ${o.time} min`);
    else if (o.time > g.time + 15) bits.push(`longer at about ${o.time} min`);
    if (o.max > g.max) bits.push(`plays up to ${o.max}`);
    if (o.rules < g.rules) bits.push('easier to teach');
    if (o.needs === 'deck' && g.needs !== 'deck') bits.push('needs only a deck of cards');
    const reason = bits.length ? bits.slice(0, 2).join(', ') : o.pitch.split('. ')[0];
    return { game: o, reason: reason.charAt(0).toUpperCase() + reason.slice(1) + (reason.endsWith('.') ? '' : '.') };
  });
}
