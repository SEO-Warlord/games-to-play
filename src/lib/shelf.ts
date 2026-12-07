// "My shelf": the games a visitor owns, kept in this browser only (localStorage). No account, no server.
const KEY = 'games-to-play:shelf';
const EVENT = 'shelf-change';

export function readShelf(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v.filter((s) => typeof s === 'string') : [];
  } catch {
    return [];
  }
}

export function writeShelf(slugs: string[]): void {
  const unique = [...new Set(slugs)];
  try {
    localStorage.setItem(KEY, JSON.stringify(unique));
  } catch {
    /* storage full or blocked: nothing we can do */
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: unique }));
}

export const hasGame = (slug: string) => readShelf().includes(slug);
export const addGame = (slug: string) => writeShelf([...readShelf(), slug]);
export const removeGame = (slug: string) => writeShelf(readShelf().filter((s) => s !== slug));

export function onShelfChange(fn: (slugs: string[]) => void): void {
  window.addEventListener(EVENT, () => fn(readShelf()));
  // Another tab changed it.
  window.addEventListener('storage', (e) => { if (e.key === KEY) fn(readShelf()); });
}

/** A backup file the visitor can keep and restore later. */
export function backupBlob(): Blob {
  const body = { site: 'games-to-play.100tinysites.com', version: 1, savedAt: new Date().toISOString(), games: readShelf() };
  return new Blob([JSON.stringify(body, null, 2)], { type: 'application/json' });
}

/** Restore from a backup file's text, merging with what is already saved. Returns how many games were added. */
export function restoreFrom(text: string, known: (slug: string) => boolean): number {
  const data = JSON.parse(text);
  const list: unknown = Array.isArray(data) ? data : data?.games;
  if (!Array.isArray(list)) throw new Error('Not a Games to Play backup');
  const before = readShelf();
  const incoming = list.filter((s): s is string => typeof s === 'string' && known(s));
  writeShelf([...before, ...incoming]);
  return readShelf().length - before.length;
}

/** Keep every "Shelf (n)" counter on the page in step. */
export function wireShelfCounts(): void {
  const paint = (n: number) => document.querySelectorAll<HTMLElement>('[data-shelf-count]').forEach((el) => (el.textContent = String(n)));
  paint(readShelf().length);
  onShelfChange((s) => paint(s.length));
}
