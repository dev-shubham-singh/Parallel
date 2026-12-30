import type { Session } from '../data/store';
export const dayKey = (t: number) => new Date(t).toLocaleDateString('en-CA');
export function stats(history: Session[]) {
  const days = new Set(history.filter(s => s.seconds >= 60 || s.completed).map(s => dayKey(s.at)));
  let streak = 0; const d = new Date();
  if (!days.has(dayKey(d.getTime()))) d.setDate(d.getDate() - 1);       // today still counts as open
  while (days.has(dayKey(d.getTime()))) { streak++; d.setDate(d.getDate() - 1); }
  const week = Array.from({ length: 7 }, (_, i) => {
    const x = new Date(); x.setDate(x.getDate() - 6 + i);
    const k = dayKey(x.getTime());
    return { label: x.toLocaleDateString(undefined, { weekday: 'narrow' }), minutes: Math.round(history.filter(s => dayKey(s.at) === k).reduce((a, s) => a + s.seconds, 0) / 60) };
  });
  return { streak, week, minutes: Math.round(history.reduce((a, s) => a + s.seconds, 0) / 60), completed: history.filter(s => s.completed).length };
}
export const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const date = (t: number) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
