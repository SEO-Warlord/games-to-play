import { describe, expect, it } from 'vitest';
import { GAMES } from '../src/data/games';
import { LISTS } from '../src/data/lists';
import { DEFAULTS, filterQuery, findGames, readFilters } from '../src/lib/finder';

describe('game data', () => {
  it('has unique slugs and sane numbers', () => {
    expect(new Set(GAMES.map((g) => g.slug)).size).toBe(GAMES.length);
    for (const g of GAMES) {
      expect(g.min, g.slug).toBeLessThanOrEqual(g.max);
      expect(g.time, g.slug).toBeGreaterThan(0);
      expect(g.teach.length, g.slug).toBeGreaterThan(0);
    }
  });
  it('every list has games and a title of 60 characters or less', () => {
    for (const l of LISTS) {
      expect(GAMES.filter(l.test).length, l.slug).toBeGreaterThanOrEqual(5);
      expect(l.title.length, l.slug).toBeLessThanOrEqual(60);
    }
  });
});

describe('findGames', () => {
  it('only returns games that fit the player count and place', () => {
    for (const players of [1, 2, 3, 4, 6, 10]) {
      for (const where of ['in', 'out'] as const) {
        for (const p of findGames(GAMES, { ...DEFAULTS, players, where })) {
          expect(p.game.min).toBeLessThanOrEqual(players);
          expect(p.game.max).toBeGreaterThanOrEqual(players);
          expect(p.game.where === 'both' || p.game.where === where).toBe(true);
        }
      }
    }
  });
  it('finds at least three games for common setups, each with reasons', () => {
    for (const players of [2, 3, 4, 6]) {
      const picks = findGames(GAMES, { ...DEFAULTS, players });
      expect(picks.length, `players ${players}`).toBeGreaterThanOrEqual(3);
      for (const p of picks.slice(0, 3)) expect(p.why.length).toBeGreaterThan(0);
    }
  });
  it('respects a deck of cards and the shelf', () => {
    for (const p of findGames(GAMES, { ...DEFAULTS, have: 'deck' })) expect(['deck', 'nothing']).toContain(p.game.needs);
    const shelf = ['catan', 'uno'];
    for (const p of findGames(GAMES, { ...DEFAULTS, have: 'shelf' }, shelf)) if (p.game.needs === 'own') expect(shelf).toContain(p.game.slug);
  });
  it('round-trips filters through the URL', () => {
    const f = { ...DEFAULTS, players: 2, where: 'out' as const, time: 30, rules: 1 as const };
    expect(readFilters(new URLSearchParams(filterQuery(f)))).toEqual(f);
  });
});
