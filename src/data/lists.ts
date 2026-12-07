// Landing pages for the searches people actually make. Each one is a filtered, ranked list
// plus a link into the finder with matching settings.
import type { Filters } from '../lib/finder';
import type { Game } from './types';

export interface Faq { q: string; a: string }

export interface GameList {
  slug: string;
  /** <title>, 60 characters at most, and never the answer itself. */
  title: string;
  h1: string;
  description: string;
  intro: string;
  /** Group the list under these headings, in order. A game goes in the first group it matches. */
  groups: { h: string; test: (g: Game) => boolean }[];
  /** Base filter: a game must pass this to appear at all. */
  test: (g: Game) => boolean;
  /** Settings for the "change it" link into the finder. */
  preset: Partial<Filters>;
  faq: Faq[];
}

const plays = (n: number) => (g: Game) => g.min <= n && g.max >= n;
const isCard = (g: Game) => g.kind === 'card' || g.kind === 'deck';

export const LISTS: GameList[] = [
  {
    slug: 'card-games-for-2-players',
    title: 'Card games for 2 players: with a deck or worth buying',
    h1: 'Card games for 2 players',
    description: 'Gin Rummy, Speed and Crazy Eights with a regular deck, plus Jaipur, Lost Cities and other card games made for two. Times, ages and how to play.',
    intro: 'Split into games you can play tonight with any deck of cards and ones made for two that are worth buying.',
    test: (g) => isCard(g) && plays(2)(g),
    groups: [
      { h: 'With a regular deck', test: (g) => g.needs === 'deck' },
      { h: 'Made for two, worth buying', test: (g) => g.needs === 'own' && g.max === 2 },
      { h: 'Also good with two', test: (g) => g.needs === 'own' && g.max > 2 },
    ],
    preset: { players: 2, have: 'deck' },
    faq: [
      { q: 'What is the easiest card game for two people?', a: 'Crazy Eights. If you can match a suit or a number you can play it, and any deck works.' },
      { q: 'Can you play Uno with two people?', a: 'Yes. With two, a Reverse card works like a Skip, so the same player goes again.' },
      { q: 'What is the best card game for two adults?', a: 'Gin Rummy with a regular deck, or Jaipur and Lost Cities if you want one made for two.' },
    ],
  },
  {
    slug: 'board-games-for-2-players',
    title: 'Board games for 2 players, from quick to deep',
    h1: 'Board games for 2 players',
    description: 'Patchwork, 7 Wonders Duel, Carcassonne and more board games that work with two. Player counts, times, ages and a quick how-to for each.',
    intro: 'Some board games are made for exactly two; others play fine with two even though they go higher. Both are here.',
    test: (g) => g.kind === 'board' && plays(2)(g),
    groups: [
      { h: 'Made for two', test: (g) => g.max === 2 },
      { h: 'Great with two, plays more', test: (g) => g.max > 2 },
    ],
    preset: { players: 2, have: 'any' },
    faq: [
      { q: 'What is a good board game for couples?', a: 'Patchwork for something calm and quick, 7 Wonders Duel for strategy, or Pandemic if you would rather play on the same team.' },
      { q: 'Is Catan good with two players?', a: 'Not out of the box: it is made for 3 or 4. Ticket to Ride or Carcassonne scratch the same itch with two.' },
    ],
  },
  {
    slug: 'games-to-play-with-a-deck-of-cards',
    title: 'Games to play with a deck of cards (rules included)',
    h1: 'Games to play with a deck of cards',
    description: 'Card games you can play with one standard deck, for 1 to 12 players: Spoons, Rummy, Hearts, Speed, Cheat and more, each with how to play.',
    intro: 'Every game here needs one standard 52-card deck and nothing else (a few need a pen for scores). Grouped by how many can play.',
    test: (g) => g.needs === 'deck',
    groups: [
      { h: 'For one', test: (g) => g.max === 1 },
      { h: 'For two', test: (g) => g.max === 2 },
      { h: 'For exactly four', test: (g) => g.min === 4 && g.max === 4 },
      { h: 'For bigger groups', test: (g) => g.max >= 7 },
      { h: 'For two to six', test: () => true },
    ],
    preset: { have: 'deck', where: 'any' },
    faq: [
      { q: 'What card games can you play with a regular deck?', a: 'Lots: Gin Rummy and Speed for two, Hearts, Spades and Euchre for four, and Spoons, Cheat and President for bigger groups.' },
      { q: 'What is a fun card game for a big group?', a: 'Spoons plays up to 12 and is chaos. Cheat and President are great for 6 to 10.' },
    ],
  },
  {
    slug: 'cooperative-board-games',
    title: 'Cooperative board games where you all win or lose',
    h1: 'Cooperative board games',
    description: 'Board and card games where everyone plays on one team: Pandemic, Forbidden Island, The Crew, Just One and more, with player counts and ages.',
    intro: 'In a co-op game you beat the game together, not each other. Good for families with sore losers and couples who would rather not compete.',
    test: (g) => !!g.coop,
    groups: [{ h: 'Co-op games', test: () => true }],
    preset: { have: 'any' },
    faq: [
      { q: 'What is the best cooperative board game for beginners?', a: 'Forbidden Island. It is simpler and cheaper than Pandemic, and kids from about 8 can join in.' },
      { q: 'Are there co-op card games?', a: 'Yes: The Mind, Hanabi and The Crew are all small card games you win as a team.' },
    ],
  },
  {
    slug: 'party-games-for-adults',
    title: 'Party games for adults that get people talking',
    h1: 'Party games for adults',
    description: 'Party games for groups of grown-ups: Codenames, Wavelength, Werewolf, Fishbowl, Telestrations and games that need no gear at all.',
    intro: 'Games for a room of adults: some in a box, some that only need paper and pens.',
    test: (g) => (g.kind === 'party' || g.style === 'bluffing') && g.max >= 6,
    groups: [
      { h: 'In a box', test: (g) => g.needs === 'own' },
      { h: 'No box needed', test: (g) => g.needs !== 'own' },
    ],
    preset: { players: 8, youngest: 18, rules: 1 },
    faq: [
      { q: 'What is a good party game for a big group of adults?', a: 'Fishbowl and Werewolf both work for 10 or more and need only paper. Codenames and Wavelength are great boxed games.' },
    ],
  },
  {
    slug: 'games-to-play-with-friends',
    title: 'Games to play with friends at home tonight',
    h1: 'Games to play with friends',
    description: 'Easy-to-teach board, card and party games for a group of friends, under an hour each, with how to play and why they work.',
    intro: 'Under an hour, easy to teach, and good with four or more. Use the finder for your exact group.',
    test: (g) => g.max >= 4 && g.min <= 5 && g.time <= 60 && g.rules <= 2 && g.age >= 7 && g.kind !== 'nogear',
    groups: [
      { h: 'Party games', test: (g) => g.kind === 'party' },
      { h: 'Card games', test: (g) => isCard(g) },
      { h: 'Board games', test: (g) => g.kind === 'board' },
      { h: 'Outside', test: (g) => g.kind === 'outdoor' },
    ],
    preset: { players: 5, youngest: 18 },
    faq: [
      { q: 'What games can I play with friends with nothing?', a: 'Charades, Fishbowl, Werewolf and Two Truths and a Lie need nothing more than paper.' },
    ],
  },
  {
    slug: 'family-board-games',
    title: 'Family board games kids and adults both enjoy',
    h1: 'Family board games',
    description: 'Board games that work for kids and grown-ups at the same table, with the youngest age on the box and how long each one takes.',
    intro: 'Board games where an 8-year-old and a grandparent can both have a good time.',
    test: (g) => g.kind === 'board' && g.age <= 8 && g.max >= 4,
    groups: [
      { h: 'From age 6 or 7', test: (g) => g.age <= 7 },
      { h: 'From age 8', test: (g) => g.age === 8 },
    ],
    preset: { players: 4, youngest: 8, rules: 1 },
    faq: [
      { q: 'What is a good first board game for a family?', a: 'Ticket to Ride or Carcassonne: both teach in five minutes and work from about 7 or 8.' },
    ],
  },
  {
    slug: 'games-to-play-outside',
    title: 'Games to play outside, with gear or without',
    h1: 'Games to play outside',
    description: 'Outdoor games for kids and adults: Kubb, Cornhole, Bocce and Backyard Cricket, plus Capture the Flag and other games that need nothing.',
    intro: 'Lawn games you buy once and running games that need nothing at all.',
    test: (g) => (g.kind === 'outdoor' || g.kind === 'nogear') && g.where !== 'in',
    groups: [
      { h: 'Need nothing', test: (g) => g.needs === 'nothing' },
      { h: 'Lawn games', test: (g) => g.needs === 'own' },
    ],
    preset: { where: 'out', have: 'any' },
    faq: [
      { q: 'What can kids play outside with no equipment?', a: 'Capture the Flag, What’s the Time Mr Wolf, Red Light Green Light and Sardines.' },
    ],
  },
  {
    slug: 'camping-games',
    title: 'Camping games for the campsite and the tent',
    h1: 'Camping games',
    description: 'Games that pack small or need nothing: card games, travel games and campsite games for kids and adults, by the fire or in the tent.',
    intro: 'Everything here fits in a pocket or needs nothing at all, so it is easy to bring.',
    test: (g) => (!!g.travel || g.needs !== 'own') && g.kind !== 'board' && g.slug !== 'texas-holdem',
    groups: [
      { h: 'In the tent or by the fire', test: (g) => g.where !== 'out' && g.needs !== 'nothing' },
      { h: 'Needs nothing', test: (g) => g.needs === 'nothing' },
    ],
    preset: { where: 'any', have: 'deck' },
    faq: [
      { q: 'What games should I bring camping?', a: 'A deck of cards covers dozens of games. Add Uno or Spot It! for kids; both are tiny.' },
    ],
  },
  {
    slug: 'backyard-games',
    title: 'Backyard games for barbecues and summer days',
    h1: 'Backyard games',
    description: 'Lawn and backyard games for parties and family barbecues: Cornhole, Kubb, Ladder Toss, Croquet, Backyard Cricket and more.',
    intro: 'Games for a lawn, a park or the beach. Most work while you hold a drink.',
    test: (g) => g.kind === 'outdoor',
    groups: [{ h: 'Backyard games', test: () => true }],
    preset: { where: 'out', have: 'any' },
    faq: [
      { q: 'What is the best backyard game for a party?', a: 'Cornhole for mixed groups, Kubb for a bit of strategy, Giant Tumbling Tower to draw a crowd.' },
    ],
  },
  {
    slug: 'games-for-large-groups',
    title: 'Games for large groups of 8 or more',
    h1: 'Games for large groups',
    description: 'Games that work for 8 to 20 people: party games, card games and outdoor games, most needing little or no gear.',
    intro: 'Most board games stop at 4 to 6 players. These keep going.',
    test: (g) => g.max >= 8,
    groups: [
      { h: 'Party games', test: (g) => g.kind === 'party' },
      { h: 'Card games', test: (g) => isCard(g) },
      { h: 'Outside', test: (g) => g.kind === 'outdoor' || g.kind === 'nogear' },
      { h: 'Board games', test: (g) => g.kind === 'board' },
    ],
    preset: { players: 10, where: 'any' },
    faq: [
      { q: 'What games work for 10 or more people?', a: 'Werewolf, Fishbowl, Charades and Spoons all play 10 or more.' },
    ],
  },
  {
    slug: 'solo-board-games',
    title: 'Solo board games and card games for one',
    h1: 'Solo board games',
    description: 'Board and card games you can play on your own, from Wingspan, Cascadia and Spirit Island to good old Solitaire.',
    intro: 'Games with a proper one-player mode.',
    test: (g) => g.min === 1 && g.kind !== 'outdoor',
    groups: [
      { h: 'Board games with a solo mode', test: (g) => g.needs === 'own' },
      { h: 'With a regular deck', test: () => true },
    ],
    preset: { players: 1 },
    faq: [
      { q: 'Can you play Wingspan alone?', a: 'Yes. It comes with a solo mode using an automated opponent.' },
      { q: 'What is a good first solo board game?', a: 'Cascadia or Sagrada: short rules, real puzzles, and both play well on your own. Move to Terraforming Mars or Spirit Island when you want a long, deep game.' },
    ],
  },
  {
    slug: 'card-games-for-3-players',
    title: 'Card games for 3 players that actually work',
    h1: 'Card games for 3 players',
    description: 'Card games that play well with three: Rummy, Crazy Eights, Spoons, Love Letter, Sushi Go! and more, with or without a regular deck.',
    intro: 'Three is an awkward number for lots of card games. These handle it well.',
    test: (g) => isCard(g) && plays(3)(g),
    groups: [
      { h: 'With a regular deck', test: (g) => g.needs === 'deck' },
      { h: 'Worth buying', test: (g) => g.needs === 'own' },
    ],
    preset: { players: 3, have: 'deck' },
    faq: [
      { q: 'Can you play Hearts with three?', a: 'Yes, with a variant: take out the 2 of clubs so the deck divides evenly. It is built for four, though.' },
    ],
  },
  {
    slug: 'board-games-like-catan',
    title: 'Board games like Catan to try next',
    h1: 'Board games like Catan',
    description: 'Liked Catan? Ticket to Ride, Carcassonne, Splendor and other games with the same build-and-grow feel, and how each one differs.',
    intro: 'Games with the same "build up your little empire" feel, without the dice luck or the 3-player minimum.',
    test: (g) => ['ticket-to-ride', 'carcassonne', 'splendor', 'kingdomino', '7-wonders', 'wingspan', 'cascadia', 'azul', 'pandemic'].includes(g.slug),
    groups: [{ h: 'Try next', test: () => true }],
    preset: { players: 4, rules: 2 },
    faq: [
      { q: 'What is like Catan but for two players?', a: 'Carcassonne or Splendor. Both play well with two and keep the building feel.' },
    ],
  },
];

/** Order games inside a list: simplest and shortest first, then by name. */
export const rankInList = (a: Game, b: Game) => a.rules - b.rules || a.time - b.time || a.name.localeCompare(b.name);
