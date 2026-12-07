/**
 * Send a custom analytics event. A no-op when analytics is off (no PUBLIC_POSTHOG_KEY, Do Not Track, localhost),
 * so callers never need to check. Pairs with src/components/Analytics.astro; copy both to other sites.
 */
type Props = Record<string, string | number | boolean>;

export function track(event: string, props: Props = {}): void {
  const ph = (window as unknown as { posthog?: { capture?: (e: string, p: Props) => void } }).posthog;
  if (ph && typeof ph.capture === 'function') ph.capture(event, props);
}

/** Like track(), but waits until calls stop for `ms` and sends only the last one (e.g. a visitor tapping several herbs). */
export function debouncedTrack(ms: number): (event: string, props?: Props) => void {
  let t: ReturnType<typeof setTimeout> | undefined;
  return (event, props = {}) => {
    clearTimeout(t);
    t = setTimeout(() => track(event, props), ms);
  };
}
