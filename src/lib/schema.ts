// schema.org JSON-LD builders.
import type { Faq } from '../data/lists';
import type { Game } from '../data/types';
import { players } from '../data/games';
import { SITE_NAME, SITE_SUMMARY } from './site';

const abs = (path: string, site: URL) => new URL(path.replace(/^\//, ''), site).href;

export function breadcrumbs(items: [string, string][], site: URL) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(path, site) })),
  };
}

export function faqPage(faq: Faq[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
}

/** Quick facts for a game page as questions. */
export function gameFaq(g: Game) {
  return faqPage([
    { q: `How many players can play ${g.name}?`, a: `${players(g)}${g.best ? `, best with ${g.best}` : ''}.` },
    { q: `How long does ${g.name} take?`, a: `About ${g.time} minutes for one game.` },
    { q: `What age is ${g.name} for?`, a: `${g.age} and up.` },
    { q: `How do you play ${g.name}?`, a: g.teach.join(' ') },
  ]);
}

export function itemList(name: string, games: Game[], site: URL) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    itemListElement: games.map((g, i) => ({ '@type': 'ListItem', position: i + 1, name: g.name, url: abs(`/games/${g.slug}/`, site) })),
  };
}

export function webApp(site: URL, path = '/', name = SITE_NAME, description = SITE_SUMMARY) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name,
    url: abs(path, site),
    description,
    applicationCategory: 'GameApplication',
    operatingSystem: 'Any',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  };
}
