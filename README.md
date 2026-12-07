# Games to Play

Board, card, party and outdoor games picked for your group: players, indoors or outdoors, youngest age, time, rules and gear in; three games with reasons out. Live at https://games-to-play.100tinysites.com (part of 100 Tiny Sites).

Astro static site on Vercel. No server, no paid APIs, no accounts.

## Where things live

- `src/data/games-*.ts`: the hand-written game list (own descriptions; names used descriptively only, no box art, no BoardGameGeek data).
- `src/data/lists.ts`: SEO list pages (`/card-games-for-2-players/` etc.), each with a finder preset and FAQ.
- `src/lib/finder.ts`: the picker, shared by the server render and the browser. Hard filters: players, where, gear. Scored: time, age, rules.
- `src/lib/shelf.ts`: "My shelf", stored in `localStorage` only (key `games-to-play:shelf`), with JSON backup and restore. Clearing site data erases it, and the site says so.
- `src/lib/og.ts`, `src/pages/og/[name].png.ts`: build-time Open Graph images.
- `src/components/Analytics.astro`: cookieless PostHog, on only when `PUBLIC_POSTHOG_KEY` is set. Events: `finder_used`, `game_viewed`, `list_viewed`, `shelf_added`, `shelf_removed`.

## Commands

```
npm install
npm run dev      # localhost:4321
npm run build    # dist/
npm run check    # astro check
npm test         # vitest
```

## Adding a game

Add an entry to the right `games-*.ts` file (unique `slug`; player counts, time and age from the box), then `npm test` and `npm run build`. It shows up on `/games/`, in any list whose test it passes, and in the finder.
