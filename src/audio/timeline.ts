import { CHECKINS, VOICE_CLIPS, type Practice } from '../content';

export const FRAME = 576 / 24000;          // seconds per MP3 frame
export const FRAME_BYTES = 144;            // 48 kbps, 24 kHz, mono, no padding
export interface Cue { at: number; dur: number; text: string; clip?: string; stage: number }
export interface Mark { start: number; end: number; name: string; short: string; instruction: string }
export interface Timeline { cues: Cue[]; stages: Mark[]; total: number }
export interface Plan { practice: Practice; minutes: number; variant: string; stageIds?: string[]; voice: string; rate: number; gap: number }

/** Lays narration over the session length (in track time, so playbackRate keeps wall time correct). */
export function buildTimeline({ practice, minutes, variant, stageIds, voice, rate, gap }: Plan): Timeline {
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
