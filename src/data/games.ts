import { BOARD } from './games-board';
import { CARD } from './games-card';
import { DECK } from './games-deck';
import { OUTDOOR } from './games-outdoor';
import type { Game } from './types';

export const GAMES: Game[] = [...BOARD, ...CARD, ...DECK, ...OUTDOOR];
export const bySlug = new Map(GAMES.map((g) => [g.slug, g]));
export const gameBySlug = (slug: string): Game | undefined => bySlug.get(slug);
export const players = (g: Game) => (g.min === g.max ? `${g.min} ${g.min === 1 ? 'player' : 'players'}` : `${g.min}–${g.max} players`);
