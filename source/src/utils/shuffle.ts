/** Pure shuffle logic, so it can be tested without a browser. */
export type Mode = 'cycle' | 'smart' | 'random';
export const MODES: readonly (readonly [Mode, string])[] = [['cycle', 'Complete Cycle'], ['smart', 'Smart Shuffle'], ['random', 'Fully Random']];
export const MODE_NOTE: Record<Mode, string> = { cycle: 'Plays every included meditation before any repeats.', smart: 'Avoids the ones you heard recently.', random: 'Any meditation each time, apart from the last one.' };
export interface Shuffle { played: string[]; recent: string[]; last: string; next: string; excluded: string[] }
export const EMPTY: Shuffle = { played: [], recent: [], last: '', next: '', excluded: [] };

export function pick(ids: string[], s: Shuffle, mode: Mode, avoid = '', random = Math.random): string {
  const pool = ids.filter(id => !s.excluded.includes(id));
  const base = pool.length ? pool : ids;
  let c = base;
  if (mode === 'cycle') { c = base.filter(id => !s.played.includes(id)); if (!c.length) c = base; }
  if (mode === 'smart') { const skip = s.recent.slice(-Math.min(7, base.length - 1)); c = base.filter(id => !skip.includes(id)); if (!c.length) c = base; }
  for (const drop of [s.last, avoid]) if (c.length > 1) c = c.filter(id => id !== drop);
  return c[Math.floor(random() * c.length)];
}
/** Call when a meditation starts. A finished cycle is cleared so the next one begins fresh. */
export function markPlayed(ids: string[], s: Shuffle, id: string): Shuffle {
  const pool = ids.filter(x => !s.excluded.includes(x));
  let played = [...new Set([...s.played, id])];
  if (pool.every(x => played.includes(x))) played = [];
  return { ...s, played, recent: [...s.recent.filter(x => x !== id), id].slice(-15), last: id, next: s.next === id ? '' : s.next };
}
