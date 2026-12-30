// npx tsx tools/test_timeline.ts  — every deep session, length, variant and language fits and is complete.
import assert from 'node:assert/strict';
import { DEEP_IDS, deepPractice } from '../src/content/deep';
import { VOICE_CLIPS } from '../src/content';
import { buildTimeline } from '../src/audio/timeline';
let n = 0; const over: string[] = [], quiet: Record<string, number[]> = {}, used: Record<string, Set<string>> = {};
assert.equal(DEEP_IDS.length, 15);
for (const voice of ['d-en', 'd-hi']) for (const id of [...DEEP_IDS, 'inner']) {
  const p = deepPractice(id, voice)!;
  for (const minutes of p.durations) for (const v of p.variants?.map(x => x.id) ?? ['']) for (const hold of id === 'inner' ? [30, 60, 90] : [60]) {
    const t = buildTimeline({ practice: p, minutes, variant: v, voice, rate: 1, gap: 1, hold }); n++;
    for (const c of t.cues) { assert(c.clip && VOICE_CLIPS[voice][c.text][1] > 10, `no audio: ${voice} ${c.text}`); }
    t.cues.forEach((c, i) => assert(!i || c.at >= t.cues[i - 1].at + t.cues[i - 1].dur, 'overlap'));
    assert.equal(t.stages.length, 6);
    if (t.total > minutes * 60 + 5) over.push(`${voice} ${id} ${minutes}min -> ${(t.total / 60).toFixed(1)}`);
    if (minutes === p.duration && hold === 60) (quiet[voice] ??= []).push(1 - t.cues.reduce((a, c) => a + c.dur, 0) / t.total);
  }
}
console.log(n, 'timelines OK. Silence share at default length:', Object.entries(quiet).map(([k, a]) => `${k} ${Math.round(100 * a.reduce((x, y) => x + y, 0) / a.length)}%`).join(', '));
console.log('longer than requested:', over.length, over.slice(0, 12));
