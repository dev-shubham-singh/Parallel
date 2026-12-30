import { FRAME, FRAME_BYTES, type Timeline } from './timeline';

/** Stitches every clip and silence into ONE mp3, so iOS keeps playing with the screen locked. */
let silenceFrame: Uint8Array | null = null;
async function fetchBytes(url: string) { const r = await fetch(url); if (!r.ok) throw new Error(url); return new Uint8Array(await r.arrayBuffer()); }
const silent = async () => silenceFrame ??= (await fetchBytes('./audio/silence.mp3')).slice(FRAME_BYTES * 8, FRAME_BYTES * 9);

/** Lossless volume change: lowers the global_gain field of an MPEG-2 mono frame (1 step = 1.5 dB). */
export function applyGain(mp3: Uint8Array, percent: number) {
  if (percent >= 100) return mp3;
  const steps = percent <= 0 ? 255 : Math.round(-20 * Math.log10(percent / 100) / 1.5);
  const out = mp3.slice();
  for (let f = 0; f + FRAME_BYTES <= out.length; f += FRAME_BYTES) {
    const bit = (f + 4) * 8 + 30;                    // main_data_begin 8, private 1, part2_3 12, big_values 9
    let g = 0; for (let i = 0; i < 8; i++) g = (g << 1) | ((out[(bit + i) >> 3] >> (7 - ((bit + i) & 7))) & 1);
    const n = Math.max(0, g - steps);
    for (let i = 0; i < 8; i++) { const b = bit + i, m = 1 << (7 - (b & 7)); out[b >> 3] = (n >> (7 - i)) & 1 ? out[b >> 3] | m : out[b >> 3] & ~m; }
  }
  return out;
}

export async function renderNarration(tl: Timeline, voice: string, volume: number): Promise<{ url: string; missing: boolean }> {
  const quiet = await silent();
  const block = new Uint8Array(FRAME_BYTES * 500);
  for (let i = 0; i < 500; i++) block.set(quiet, i * FRAME_BYTES);
  const cache = new Map<string, Uint8Array | null>();
  await Promise.all([...new Set(tl.cues.map(c => c.clip).filter(Boolean) as string[])].map(async id => {
    try { cache.set(id, applyGain(await fetchBytes(`./audio/${voice}/${id}.mp3`), volume)); } catch { cache.set(id, null); }
  }));
  const parts: Uint8Array[] = [];
  let frames = 0, missing = false;
  const pad = (to: number) => { let n = to - frames; while (n > 0) { const k = Math.min(n, 500); parts.push(block.subarray(0, k * FRAME_BYTES)); n -= k; frames += k; } };
  for (const cue of tl.cues) {
    const data = cue.clip ? cache.get(cue.clip) : null;
    if (!data) { missing = true; continue; }
    pad(Math.round(cue.at / FRAME));
    cue.at = frames * FRAME;
    parts.push(data); frames += data.length / FRAME_BYTES;
  }
  pad(Math.round(tl.total / FRAME));
  return { url: URL.createObjectURL(new Blob(parts as BlobPart[], { type: 'audio/mpeg' })), missing };
}
