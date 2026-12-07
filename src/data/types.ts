export type Kind = 'board' | 'card' | 'party' | 'deck' | 'outdoor' | 'nogear';
export type Where = 'in' | 'out' | 'both';
/** own = a game you buy; deck = a standard 52-card deck; nothing = no gear (maybe paper and a pen). */
export type Needs = 'own' | 'deck' | 'nothing';

export interface Game {
  slug: string;
  name: string;
  kind: Kind;
  /** A short sub-label, e.g. "trading", "trick-taking". */
  style: string;
  where: Where;
  min: number;
  max: number;
  /** Player count it is best at, when there is a clear one. */
  best?: number;
  /** Typical minutes for one game, from the box. */
  time: number;
  /** Youngest age on the box (or a sensible one for folk games). */
  age: number;
  /** 1 simple, 2 some rules, 3 deep. */
  rules: 1 | 2 | 3;
  needs: Needs;
  /** Extra gear for deck or no-gear games, e.g. "paper and a pen". */
  gear?: string;
  coop?: boolean;
  /** Small enough to take camping or travelling. */
  travel?: boolean;
  pitch: string;
  goodFor: string[];
  teach: string[];
  love: string[];
  watch: string[];
}

export const KINDS: Record<Kind, { label: string; plural: string; color: string }> = {
  board: { label: 'Board game', plural: 'Board games', color: '#2F5FD0' },
  card: { label: 'Card game', plural: 'Card games', color: '#C93A33' },
  party: { label: 'Party game', plural: 'Party games', color: '#7044C2' },
  deck: { label: 'Deck of cards', plural: 'Games with a deck of cards', color: '#1C1F33' },
  outdoor: { label: 'Lawn game', plural: 'Lawn and backyard games', color: '#23774A' },
  nogear: { label: 'No gear', plural: 'Games with no gear', color: '#8A4F00' },
};

export const RULES = ['', 'Simple', 'Some rules', 'Deep'] as const;
