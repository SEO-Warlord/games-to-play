#!/usr/bin/env node
/**
 * site-check: the shared rules every 100 Tiny Sites microsite must pass, run against the BUILT site.
 *
 * MASTER COPY lives in SEO-Warlord/100-tiny-sites at tools/site-check/site-check.mjs.
 * Each site repo carries an identical copy at scripts/site-check.mjs. Change rules HERE, then run
 * `node tools/site-check/sync.mjs` to see which copies are stale (add --push to open PRs that update them).
 *
 * Usage (in a site repo, after `npm run build`):
 *   node scripts/site-check.mjs --host https://www.example.com [--dist dist]
 * Usage (tracker only):
 *   node tools/site-check/site-check.mjs --sites-json src/data/sites.json
 *
 * No dependencies, Node 20+. Exit code 1 when any error is found; warnings never fail the build.
 * Every rule here came from a correction Angelos made; the comment on each says which.
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

// ---------------------------------------------------------------------------------------------
// Rules config (one place). Keep it short and say why each line exists.
// ---------------------------------------------------------------------------------------------
const TITLE_MAX = 60; // Angelos, 6 Dec 2026: titles max 60 chars.
const DESCRIPTION_MAX = 160; // warning only: Google cuts longer descriptions.
const WHAT_MAX = 90; // sites.json blurb: longer ones break the tracker cards (tracker PR #22).

/**
 * Titles must not give away the answer (Angelos, 6 Dec 2026): the answer goes in the meta description.
 * These patterns catch "answers" (amounts, ratios, durations, temperatures, yes/no verdicts).
 * Allowed per site below, e.g. the coffee ratio in Brew This Morning's method/recipe titles (7 Dec 2026).
 */
const ANSWER_PATTERNS = [
  { name: 'ratio', re: /\b\d+(?:\.\d+)?\s*:\s*\d+(?:\.\d+)?\b/ },
  {
    name: 'amount or duration',
    re: /\b\d+(?:[.,]\d+)?(?:\s*(?:-|–|to)\s*\d+(?:[.,]\d+)?)?\s*(?:seconds?|secs?|minutes?|mins?|hours?|hrs?|days?|weeks?|months?|years?|°\s*[CF]?|degrees?|grams?|g|kg|ml|l|litres?|liters?|oz|cups?|tbsp|tsp|km|miles?|mi|%|percent)\b/i,
  },
  { name: 'yes/no verdict', re: /[?:—–]\s*(?:yes|no|nope|safe|unsafe|not safe|probably not|probably)\b/i },
];

/** Per-host exceptions. Key = site host. Keep each one tied to a decision Angelos made. */
const SITE_RULES = {
  'www.brewthismorning.com': {
    // Angelos, 7 Dec 2026: the coffee ratio in method/recipe titles is fine (brew #6).
    titleAnswerAllowed: [/\b\d+(?:\.\d+)?\s*:\s*\d+(?:\.\d+)?\b/],
  },
};

/**
 * No email signups or alert CTAs (Angelos, 4 Dec 2026: no mailing service, doesn't want one).
 * Checked on visible text and on form inputs.
 */
const EMAIL_CTA_PATTERNS = [
  /\bnewsletter\b/i,
  /\bsubscribe\b/i,
  /\bsign ?up for (?:email|updates|alerts|our)\b/i,
  /\b(?:email|e-mail) (?:me|alerts?|updates?|reminders?)\b/i,
  /\bget (?:alerts?|updates?|reminders?) by email\b/i,
  /\bjoin (?:the|our) (?:mailing )?list\b/i,
  /\bmailing list\b/i,
];

/** Hosts that must never appear in a built page's absolute URLs (preview or dev hosts leaking into prod). */
const BAD_HOSTS = [/\.vercel\.app$/i, /^localhost$/i, /^127\.0\.0\.1$/];
const TRACKER_DOMAIN = '100tinysites.com';

// ---------------------------------------------------------------------------------------------
// Tiny helpers (regex HTML parsing is fine for Astro's static output).
// ---------------------------------------------------------------------------------------------
const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};
const decode = (s) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return m ? decode(m[2] ?? m[3] ?? m[4] ?? '') : null;
};
const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, 'gi')) ?? [];
const metaContent = (html, key, value) => {
  const t = tags(html, 'meta').find((m) => (attr(m, key) ?? '').toLowerCase() === value);
  return t ? attr(t, 'content') : null;
};
const linkHref = (html, rel) => {
  const t = tags(html, 'link').find((m) => (attr(m, 'rel') ?? '').toLowerCase().split(/\s+/).includes(rel));
  return t ? attr(t, 'href') : null;
};
const visibleText = (html) =>
  decode(
    html
      .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
      .replace(/<template\b[\s\S]*?<\/template>/gi, ' ')
      .replace(/<[^>]+>/g, ' '),
  ).replace(/\s+/g, ' ');
const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

const problems = [];
const error = (where, rule, msg) => problems.push({ level: 'error', where, rule, msg });
const warn = (where, rule, msg) => problems.push({ level: 'warn', where, rule, msg });

// ---------------------------------------------------------------------------------------------
// Host rule (Angelos, 4 Dec 2026): own domains use https://www.<domain>; 100tinysites.com
// subdomains use the bare subdomain, never www.
// ---------------------------------------------------------------------------------------------
function hostProblem(url, expectedOrigin) {
  let u;
  try {
    u = new URL(url);
  } catch {
    return `not an absolute URL: ${url}`;
  }
  if (u.protocol !== 'https:') return `not https: ${url}`;
  if (BAD_HOSTS.some((re) => re.test(u.hostname))) return `preview/dev host: ${url}`;
  if (expectedOrigin && u.origin !== expectedOrigin) return `host should be ${expectedOrigin}: ${url}`;
  return null;
}

export function checkHostShape(origin) {
  const u = new URL(origin);
  const h = u.hostname;
  if (u.protocol !== 'https:') return 'must be https';
  if (h.endsWith(`.${TRACKER_DOMAIN}`) && h !== `www.${TRACKER_DOMAIN}`) {
    if (h.startsWith('www.')) return '100tinysites.com subdomains never use www';
    return null;
  }
  if (!h.startsWith('www.')) return 'own-domain sites must use https://www.<domain>';
  return null;
}

// ---------------------------------------------------------------------------------------------
// Built-site checks
// ---------------------------------------------------------------------------------------------
function checkSite(distDir, host) {
  const origin = new URL(host).origin;
  const shape = checkHostShape(origin);
  if (shape) error('--host', 'host', `${origin}: ${shape}`);
  const hostname = new URL(origin).hostname;
  const siteRules = SITE_RULES[hostname] ?? {};
  const bareDomain = hostname.replace(/^www\./, '');

  if (!existsSync(distDir)) {
    error(distDir, 'build', 'build output folder not found (run npm run build first)');
    return;
  }
  const files = walk(distDir);
  const rel = (f) => '/' + relative(distDir, f).split(sep).join('/');
  const fileSet = new Set(files.map(rel));
  const pages = files.filter((f) => f.endsWith('.html'));
  if (pages.length === 0) error(distDir, 'build', 'no HTML pages found');

  const titles = new Map();
  for (const file of pages) {
    const path = rel(file);
    const html = readFileSync(file, 'utf8');
    const isRedirect = /<meta[^>]+http-equiv=["']?refresh/i.test(html);
    if (isRedirect) continue; // Astro redirect stubs carry no SEO tags.
    const is404 = /^\/(404|500)(\.html|\/index\.html)$/.test(path);
    const noindex = /noindex/i.test(metaContent(html, 'name', 'robots') ?? '');

    // Title
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = titleMatch ? decode(titleMatch[1]).replace(/\s+/g, ' ').trim() : '';
    if (!title) error(path, 'title', 'missing <title>');
    else {
      if (title.length > TITLE_MAX) error(path, 'title-length', `${title.length} chars (max ${TITLE_MAX}): "${title}"`);
      if (!is404 && !noindex) {
        for (const p of ANSWER_PATTERNS) {
          const m = title.match(p.re);
          if (!m) continue;
          if ((siteRules.titleAnswerAllowed ?? []).some((re) => re.test(m[0]))) continue;
          // A number that is also in the page's URL is the topic the visitor searched for
          // (e.g. /cups/2-cups/ "How much coffee for 2 cups"), not the answer.
          const digits = m[0].match(/\d+/g) ?? [];
          if (digits.length && digits.every((d) => new RegExp(`(^|[^0-9])${d}([^0-9]|$)`).test(path))) continue;
          error(path, 'title-answer', `title gives away the answer (${p.name} "${m[0].trim()}"); move it to the meta description: "${title}"`);
        }
        if (titles.has(title)) warn(path, 'title-duplicate', `same title as ${titles.get(title)}: "${title}"`);
        else titles.set(title, path);
      }
    }

    // Meta description
    const desc = metaContent(html, 'name', 'description');
    if (!is404 && !noindex) {
      if (!desc || !desc.trim()) error(path, 'description', 'missing meta description (answers belong there)');
      else if (desc.length > DESCRIPTION_MAX) warn(path, 'description-length', `${desc.length} chars (Google shows ~${DESCRIPTION_MAX})`);
    }

    // Canonical + og:url
    if (!is404 && !noindex) {
      const canonical = linkHref(html, 'canonical');
      if (!canonical) error(path, 'canonical', 'missing <link rel="canonical">');
      else {
        const p = hostProblem(canonical, origin);
        if (p) error(path, 'canonical-host', p);
      }
      const ogUrl = metaContent(html, 'property', 'og:url');
      if (ogUrl) {
        const p = hostProblem(ogUrl, origin);
        if (p) error(path, 'og-url-host', p);
      }
    }

    // Any absolute URL in the page that points at the wrong form of this site's own host,
    // a vercel.app preview host or localhost (covers JSON-LD, og:image, links).
    const urls = html.match(/https?:\/\/[a-z0-9.-]+(?::\d+)?/gi) ?? [];
    const flagged = new Set();
    for (const u of urls) {
      let h;
      try {
        h = new URL(u).hostname.toLowerCase();
      } catch {
        continue;
      }
      if (flagged.has(h)) continue;
      const sameSite = h === bareDomain || h === `www.${bareDomain}` || h === hostname;
      if (BAD_HOSTS.some((re) => re.test(h))) {
        flagged.add(h);
        error(path, 'leaked-host', `page links to ${u}`);
      } else if (sameSite && h !== hostname) {
        flagged.add(h);
        error(path, 'wrong-host', `page uses ${h}, should be ${hostname}`);
      } else if (sameSite && u.startsWith('http://')) {
        flagged.add(h);
        error(path, 'wrong-host', `page uses http:// for its own host`);
      }
    }

    // PostHog component present (Angelos, 6 Dec 2026). CI builds with a dummy PUBLIC_POSTHOG_KEY,
    // so the component's inline script must be in every page.
    if (!/posthog\.init\(/.test(html)) error(path, 'posthog', 'PostHog Analytics component missing (build with PUBLIC_POSTHOG_KEY set)');

    // No email signups / alert CTAs
    for (const t of tags(html, 'input')) {
      if ((attr(t, 'type') ?? '').toLowerCase() === 'email') error(path, 'no-email', 'page has an email input');
    }
    const text = visibleText(html);
    for (const re of EMAIL_CTA_PATTERNS) {
      const m = text.match(re);
      if (m) {
        const at = Math.max(0, m.index - 40);
        error(path, 'no-email', `email/alert CTA wording "${m[0]}": …${text.slice(at, m.index + 60).trim()}…`);
      }
    }

    // Broken internal links (root-relative hrefs that don't exist in the build)
    for (const t of [...tags(html, 'a'), ...tags(html, 'link')]) {
      const href = attr(t, 'href');
      if (!href || !href.startsWith('/') || href.startsWith('//')) continue;
      const clean = decodeURI(href.split('#')[0].split('?')[0]);
      if (!clean || clean.startsWith('/api/') || clean.startsWith('/_vercel/')) continue;
      const candidates = [clean, clean.replace(/\/$/, '') + '/index.html', clean.replace(/\/$/, '') + '.html'];
      if (!candidates.some((c) => fileSet.has(c))) error(path, 'broken-link', `links to ${href}, which isn't in the build`);
    }
  }

  // Sitemap + robots
  const sitemaps = files.filter((f) => /sitemap[^/]*\.xml$/.test(f));
  if (sitemaps.length === 0) error('/sitemap', 'sitemap', 'no sitemap*.xml in the build');
  for (const f of sitemaps) {
    const xml = readFileSync(f, 'utf8');
    const locs = [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => decode(m[1]));
    if (locs.length === 0) error(rel(f), 'sitemap', 'sitemap has no <loc> entries');
    const bad = locs.map((l) => [l, hostProblem(l, origin)]).filter(([, p]) => p);
    if (bad.length) error(rel(f), 'sitemap-host', `${bad.length} of ${locs.length} URLs wrong, e.g. ${bad[0][1]}`);
  }
  const robotsFile = join(distDir, 'robots.txt');
  if (!existsSync(robotsFile)) error('/robots.txt', 'robots', 'no robots.txt in the build');
  else {
    const robots = readFileSync(robotsFile, 'utf8');
    const sm = robots.match(/^\s*sitemap:\s*(\S+)/im);
    if (!sm) error('/robots.txt', 'robots', 'robots.txt has no Sitemap: line');
    else {
      const p = hostProblem(sm[1], origin);
      if (p) error('/robots.txt', 'robots-host', p);
    }
    if (/^\s*disallow:\s*\/\s*$/im.test(robots)) error('/robots.txt', 'robots', 'robots.txt blocks the whole site');
  }
  return pages.length;
}

// ---------------------------------------------------------------------------------------------
// sites.json (tracker repo only): every site has a complete, short entry.
// ---------------------------------------------------------------------------------------------
function contrastWithInk(hex, ink = '#111111') {
  const lum = (h) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [a, b] = [lum(hex), lum(ink)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}

function checkSitesJson(file) {
  const sites = JSON.parse(readFileSync(file, 'utf8'));
  const seen = { name: new Map(), url: new Map(), short: new Map(), color: new Map(), repo: new Map() };
  for (const s of sites) {
    const where = `sites.json: ${s.name ?? '(no name)'}`;
    for (const k of ['name', 'short', 'url', 'repo', 'what', 'color', 'launched']) {
      if (!s[k] || !String(s[k]).trim()) error(where, 'sites-json', `missing "${k}"`);
    }
    if (s.what && s.what.length > WHAT_MAX) error(where, 'sites-json', `"what" is ${s.what.length} chars (max ${WHAT_MAX})`);
    if (s.color && !/^#[0-9a-f]{6}$/i.test(s.color)) error(where, 'sites-json', `colour ${s.color} isn't #RRGGBB`);
    else if (s.color && contrastWithInk(s.color) < 4.5) error(where, 'sites-json', `colour ${s.color} is too dark for the sticker's black text (contrast ${contrastWithInk(s.color).toFixed(1)}, needs 4.5)`);
    if (s.url) {
      try {
        const u = new URL(s.url);
        const shape = checkHostShape(u.origin);
        if (shape) error(where, 'sites-json-host', `${s.url}: ${shape}`);
        if (u.pathname !== '/') warn(where, 'sites-json', `url has a path: ${s.url}`);
      } catch {
        error(where, 'sites-json', `bad url: ${s.url}`);
      }
    }
    for (const k of Object.keys(seen)) {
      if (!s[k]) continue;
      const v = String(s[k]).toLowerCase();
      if (seen[k].has(v)) error(where, 'sites-json-unique', `"${k}" ${s[k]} is also used by ${seen[k].get(v)}`);
      else seen[k].set(v, s.name);
    }
  }
  return sites.length;
}

// ---------------------------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------------------------
import { pathToFileURL } from 'node:url';
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let summary;
  if (arg('sites-json')) {
    summary = `${checkSitesJson(arg('sites-json'))} sites.json entries`;
  } else {
    const host = arg('host', process.env.SITE_CHECK_HOST);
    if (!host) {
      console.error('Usage: node site-check.mjs --host https://<site host> [--dist dist]');
      process.exit(2);
    }
    summary = `${checkSite(arg('dist', 'dist'), host)} pages`;
  }

  const errors = problems.filter((p) => p.level === 'error');
  const warnings = problems.filter((p) => p.level === 'warn');
  const byRule = (list) => {
    const m = new Map();
    for (const p of list) m.set(p.rule, [...(m.get(p.rule) ?? []), p]);
    return m;
  };
  const MAX_PER_RULE = Number(arg('max', 15));
  const gha = !!process.env.GITHUB_ACTIONS;
  for (const [label, list] of [
    ['ERROR', errors],
    ['warning', warnings],
  ]) {
    for (const [rule, items] of byRule(list)) {
      console.log(`\n${label} ${rule} (${items.length})`);
      for (const p of items.slice(0, MAX_PER_RULE)) {
        console.log(`  ${p.where}  ${p.msg}`);
        if (gha && p.level === 'error') console.log(`::error title=site-check ${rule}::${p.where} ${p.msg}`.replace(/\n/g, ' '));
      }
      if (items.length > MAX_PER_RULE) console.log(`  …and ${items.length - MAX_PER_RULE} more`);
    }
  }
  console.log(`\nsite-check: ${summary}, ${errors.length} errors, ${warnings.length} warnings`);
  if (process.env.GITHUB_STEP_SUMMARY) {
    const { appendFileSync } = await import('node:fs');
    const lines = [`### site-check: ${errors.length} errors, ${warnings.length} warnings (${summary})`, ''];
    for (const [rule, items] of byRule(errors)) lines.push(`- **${rule}** (${items.length}): ${items[0].where} ${items[0].msg}`);
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n');
  }
  process.exit(errors.length ? 1 : 0);
}
