import { CHECKINS, VOICE_CLIPS, type Practice } from '../content';

export const FRAME = 576 / 24000;          // seconds per MP3 frame
export const FRAME_BYTES = 144;            // 48 kbps, 24 kHz, mono, no padding
export interface Cue { at: number; dur: number; text: string; clip?: string; stage: number }
export interface Mark { start: number; end: number; name: string; short: string; instruction: string }
export interface Timeline { cues: Cue[]; stages: Mark[]; total: number }
export interface Plan { practice: Practice; minutes: number; variant: string; stageIds?: string[]; voice: string; rate: number; gap: number; hold?: number }

/** Lays narration over the session length (in track time, so playbackRate keeps wall time correct). */
export function buildTimeline(plan: Plan): Timeline {
  if (plan.practice.category === 'Deep Inner Dialogue') return buildDeep(plan);
  const { practice, minutes, variant, stageIds, voice, rate, gap } = plan;
  const total = minutes * 60 * rate;
  const clips = VOICE_CLIPS[voice] ?? {};
  const length = (t: string) => clips[t] ? clips[t][1] * FRAME : t.split(' ').length * 0.45 + 0.6;
  let stages = practice.stages.filter(s => !stageIds?.length || stageIds.includes(s.id));
  if (!stages.length) stages = practice.stages;
  const weight = stages.reduce((a, s) => a + s.weight, 0);
  const v = practice.variants?.find(x => x.id === variant) ?? practice.variants?.[0];
  const cues: Cue[] = [], marks: Mark[] = [];
  let start = 0, check = 0;
  stages.forEach((s, i) => {
    const budget = total * s.weight / weight;
    let lines = [...s.lines, ...(s.variant && v ? v.lines : [])].map(l => ({ text: l.replace(/^\?/, ''), optional: l.startsWith('?') }));
    const min = () => lines.reduce((a, l) => a + length(l.text) + 1.6, 0);
    for (let j = lines.length - 1; j >= 0 && min() > budget; j--) if (lines[j].optional) lines.splice(j, 1);
    const speech = lines.reduce((a, l) => a + length(l.text), 0);
    const n = Math.max(lines.length, 1);
    const pause = Math.max(1, Math.min((budget - speech) / n, 7 * gap));
    let t = start + 1.2;
    for (const l of lines) { const d = length(l.text); cues.push({ at: t, dur: d, text: l.text, clip: clips[l.text]?.[0], stage: i }); t += d + pause; }
    // Long silences, with an occasional soft check-in. None in the closing stage.
    const quietEnd = start + budget;
    if (i < stages.length - 1) for (let q = t + 50; q < quietEnd - 25; q += 80) {
      const text = CHECKINS[check++ % CHECKINS.length];
      cues.push({ at: q, dur: length(text), text, clip: clips[text]?.[0], stage: i });
    }
    const end = Math.max(quietEnd, t);
    marks.push({ start, end, name: s.name, short: s.short, instruction: s.instruction });
    start = end;
  });
  return { cues, stages: marks, total: start };
}

/** Deep meditations carry their own silences: "text|12" rests 12 s, "|H" is the listener's reflection time.
 *  Short sessions drop optional lines and shorten rests; long ones lengthen the rests in the central stages.
 *  Narration speed is never changed to fit. */
function buildDeep({ practice, minutes, variant, stageIds, voice, rate, gap, hold = 60 }: Plan): Timeline {
  const total = minutes * 60 * rate;
  const clips = VOICE_CLIPS[voice] ?? {};
  const length = (t: string) => clips[t]?.[1] ? clips[t][1] * FRAME : t.split(' ').length * 0.5 + 0.6;
  const stages = practice.stages.filter(s => !stageIds?.length || stageIds.includes(s.id));
  const v = practice.variants?.find(x => x.id === variant) ?? practice.variants?.[0];
  const parts = stages.map(s => [...(s.variant && v ? (s.id === 's2' ? [...s.lines, ...v.lines] : [...v.lines, ...s.lines]) : s.lines)].map(raw => {
    const [, opt, text, p] = /^(\??)(.*?)(?:\|(\d+|H))?$/.exec(raw)!;
    return { text, optional: !!opt, fixed: p === 'H', pause: p === 'H' ? hold * rate : Number(p ?? 8) * gap * rate };
  }));
  const speech = (l: typeof parts[number]) => l.reduce((a, x) => a + length(x.text), 0);
  const fixed = (l: typeof parts[number]) => l.reduce((a, x) => a + (x.fixed ? x.pause : 0), 0);
  const soft = (l: typeof parts[number]) => l.reduce((a, x) => a + (x.fixed ? 0 : x.pause), 0);
  const natural = () => parts.reduce((a, l) => a + speech(l) + fixed(l) + soft(l), 0);
  // Too long even with rests at 40%? Leave out optional lines.
  for (let i = parts.length - 1; i >= 0; i--) for (let j = parts[i].length - 1; j >= 0; j--)
    if (parts[i][j].optional && parts.reduce((a, l) => a + speech(l) + fixed(l) + soft(l) * 0.4, 0) > total) parts[i].splice(j, 1);
  // Short of time: shrink every rest alike. Spare time: stretch rests, mostly in the central stages,
  // each up to a ceiling; anything still left is shared among the central rests, never dumped at the end.
  const central = stages.map(s => ['s3', 's4'].includes(s.id) || practice.id === 'inner');
  const rests = parts.flatMap((l, i) => l.map(x => ({ x, i }))).filter(r => !r.x.fixed);
  const rest = rests.map(r => r.x.pause);
  let spare = total - 1.5 - natural();
  if (spare < 0) { const f = Math.max(0.2, 1 + spare / Math.max(1, soft(parts.flat()))); rest.forEach((p, k) => rest[k] = Math.max(2.5, p * f)); }
  else {
    for (let pass = 0; pass < 6 && spare > 1; pass++) {
      const open = rests.map((r, k) => ({ k, w: rest[k] * (central[r.i] ? 2 : 1), room: Math.max(r.x.pause, (central[r.i] ? 45 : 25) * rate) - rest[k] })).filter(o => o.room > 0.5);
      const sum = open.reduce((a, o) => a + o.w, 0);
      if (!sum) break;
      let used = 0;
      for (const o of open) { const add = Math.min(o.room, spare * o.w / sum); rest[o.k] += add; used += add; }
      spare -= used;
    }
    const mid = rests.map((r, k) => central[r.i] ? k : -1).filter(k => k >= 0);
    if (spare > 1) mid.forEach(k => rest[k] += spare / mid.length);
  }
  const length2 = new Map(rests.map((r, k) => [r.x, rest[k]]));
  const cues: Cue[] = [], marks: Mark[] = [];
  let t = 1.5;
  parts.forEach((lines, i) => {
    const start = marks.length ? marks[marks.length - 1].end : 0;
    for (const l of lines) {
      const d = length(l.text);
      cues.push({ at: t, dur: d, text: l.text, clip: clips[l.text]?.[0], stage: i });
      t += d + (l.fixed ? l.pause : length2.get(l)!);
    }
    marks.push({ start, end: t, name: stages[i].name, short: stages[i].short, instruction: stages[i].instruction });
  });
  const end = Math.max(total, t);
  marks[marks.length - 1].end = end;
  return { cues, stages: marks, total: end };
}
