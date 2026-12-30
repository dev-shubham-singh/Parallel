import { DEEP, DEEP_IDS, DEEP_VOICES, deepPractice } from '../content/deep';
import { getPrefs, load, save } from '../data/store';
import { EMPTY, markPlayed, pick, type Shuffle } from '../utils/shuffle';
import type { SessionConfig } from '../audio/useSession';
import { quickStart } from './player-launch';

export const getShuffle = (): Shuffle => ({ ...EMPTY, ...load<Partial<Shuffle>>('is.shuffle', {}) });
export const setShuffle = (s: Shuffle) => save('is.shuffle', s);
/** The meditation offered on the home screen. It stays until played or reshuffled. */
export function upNext(): string {
  const s = getShuffle();
  if (s.next && DEEP_IDS.includes(s.next) && !s.excluded.includes(s.next)) return s.next;
  const next = pick(DEEP_IDS, s, getPrefs().shuffle);
  setShuffle({ ...s, next });
  return next;
}
export function reshuffle() { const s = getShuffle(); const next = pick(DEEP_IDS, s, getPrefs().shuffle, s.next); setShuffle({ ...s, next }); return next; }
export function startDeep(id: string, o: Partial<SessionConfig> = {}) {
  const lang = getPrefs().lang, p = deepPractice(id)!;
  const variant = o.variant ?? p.variants?.[0].id ?? '';
  if (id !== 'inner') setShuffle(markPlayed(DEEP_IDS, getShuffle(), id));
  const d = getPrefs().duration;
  quickStart({ practiceId: id, minutes: p.durations.includes(d) ? d : p.duration, variant, voice: DEEP_VOICES[lang].id, ambience: p.ambience, art: p.art, title: p.title, ...o });
}
/** One tap: draw by the chosen shuffle mode and start. */
export function surprise() { const s = getShuffle(); startDeep(pick(DEEP_IDS, s, getPrefs().shuffle)); }
export const deepTitle = (id: string) => DEEP.find(p => p.id === id)?.title ?? '';
