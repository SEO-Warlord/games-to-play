import type { Kind } from '../data/types';

/** Inner SVG markup (32x32 grid) for each kind. Used by KindIcon.astro and the browser-side renderers. */
export const KIND_PATHS: Record<Kind, string> = {
  board: '<path d="M16 3l11 6.5v13L16 29 5 22.5v-13z"/><path d="M16 3v26M5 9.5l22 13M27 9.5l-22 13"/>',
  card: '<rect x="5" y="7" width="14" height="20" rx="2.5" transform="rotate(-10 12 17)"/><rect x="13" y="5" width="14" height="20" rx="2.5"/><path d="M20 11l2.5 4-2.5 4-2.5-4z" fill="currentColor"/>',
  deck: '<rect x="8" y="4" width="16" height="24" rx="2.5"/><path d="M16 10c-2.5 3-5 4.5-5 7a2.6 2.6 0 0 0 5 1 2.6 2.6 0 0 0 5-1c0-2.5-2.5-4-5-7zM16 18v4"/>',
  party: '<path d="M4 7h17v11H11l-5 4v-4H4z"/><path d="M24 12h4v10h-2v3l-4-3h-7"/>',
  outdoor: '<circle cx="10" cy="22" r="5"/><path d="M21 27V9M17 27V13M25 27V13"/><path d="M3 29h26"/>',
  nogear: '<path d="M9 29V4"/><path d="M9 5h15l-4 5 4 5H9"/>',
};

export const CHECK = '<path d="M5 12l4.5 4.5L19 7"/>';
export const ALERT = '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.5"/>';
export const COFFEE = 'M4 8h13v5a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6zM17 10h1.5a2.5 2.5 0 0 1 0 5H17';
export const SHELF = 'M3 20h18M5 20V6h3v14M10 20V4h3v16M15.5 20l-1-13 3-.4 1.6 13.2';
export const ARROW = 'M5 12h14M13 6l6 6-6 6';
