/** Procedurally synthesised ambience and music. No audio files, works offline.
 *  Volume and fades are baked into the WAV because iOS ignores HTMLMediaElement.volume. */
const SR = 22050, LOOP = 40, N = SR * LOOP, TAU = Math.PI * 2;

function rng(seed: number) { return () => ((seed = (seed * 16807) % 2147483647) / 2147483647); }
/** Sine whose frequency is snapped to whole cycles per loop, so loops are seamless. */
const snap = (f: number) => Math.round(f * LOOP) / LOOP;
function noise(seed: number, lp: number, hp = 0) {
  const r = rng(seed), out = new Float32Array(N + SR), a = Math.exp(-TAU * lp / SR), b = Math.exp(-TAU * hp / SR);
  let y = 0, z = 0;
  for (let i = 0; i < out.length; i++) { y = y * a + (r() * 2 - 1) * (1 - a); z = z * b + y * (1 - b); out[i] = hp ? y - z : y; }
  const x = out.subarray(0, N);                       // crossfade the tail into the head
  for (let i = 0; i < SR; i++) { const k = i / SR; x[i] = x[i] * Math.sqrt(k) + out[N + i] * Math.sqrt(1 - k); }
  return x;
}
function tone(buf: Float32Array, f: number, amp: number, env: (t: number) => number = () => 1) {
  const w = TAU * snap(f) / SR; for (let i = 0; i < N; i++) buf[i] += Math.sin(w * i) * amp * env(i / SR);
}
const swell = (period: number, phase = 0) => (t: number) => 0.5 - 0.5 * Math.cos(TAU * snap(1 / period) * t + phase);
function strike(buf: Float32Array, at: number, f: number, amp: number, decay: number) {
  for (const [ratio, a] of [[1, 1], [2.71, 0.35], [5.1, 0.12]]) {
    const w = TAU * f * ratio / SR, w2 = TAU * (f * ratio + 0.7) / SR;
    for (let i = 0; i < SR * decay * 3; i++) {
      const env = Math.min(1, i / 300) * Math.exp(-i / (SR * decay / ratio ** 0.5));
      buf[(Math.floor(at * SR) + i) % N] += (Math.sin(w * i) + Math.sin(w2 * i)) * 0.5 * env * amp * a;
    }
  }
}
export function synth(kind: string): Float32Array {
  const out = new Float32Array(N), r = rng(7);
  const add = (src: Float32Array, amp: number, env?: (t: number) => number) => { for (let i = 0; i < N; i++) out[i] += src[i] * amp * (env ? env(i / SR) : 1); };
  if (kind === 'rain') {
    add(noise(1, 6000, 500), 0.55); add(noise(2, 500), 0.5);
    for (let k = 0; k < 1400; k++) { const at = Math.floor(r() * N), a = r() ** 4 * 0.35, w = TAU * (1800 + r() * 3000) / SR; for (let i = 0; i < 90; i++) out[(at + i) % N] += Math.sin(w * i) * a * Math.exp(-i / 18); }
  } else if (kind === 'ocean') {
    add(noise(3, 700), 1.5, t => 0.12 + swell(10)(t) ** 2.5); add(noise(4, 3500, 800), 0.5, t => swell(10, -0.7)(t) ** 4); add(noise(5, 180), 1.2);
  } else if (kind === 'wind') {
    add(noise(6, 500, 90), 1.8, t => 0.3 + swell(13)(t) * 0.7); add(noise(7, 1400, 600), 0.6, t => swell(8, 2)(t) ** 3);
  } else if (kind === 'forest') {
    add(noise(8, 1200, 150), 0.6, t => 0.4 + swell(20)(t) * 0.6);
    for (let k = 0; k < 26; k++) {
      let at = Math.floor(r() * N); const f = 2200 + r() * 2200, amp = 0.02 + r() * 0.05;
      for (let c = 0; c < 2 + r() * 4; c++) { const len = SR * (0.06 + r() * 0.08); let ph = 0; for (let i = 0; i < len; i++) { ph += TAU * f * (1 + 0.25 * Math.sin(i / len * Math.PI)) / SR; out[(at + i) % N] += Math.sin(ph) * amp * Math.sin(i / len * Math.PI); } at += len + SR * 0.05; }
    }
  } else if (kind === 'cosmic') {
    [[55, .2], [82.4, .11], [110.3, .08], [164.8, .05], [220.4, .03]].forEach(([f, a], i) => { tone(out, f, a, t => 0.45 + 0.55 * swell(20 + i * 5, i)(t)); tone(out, f + 0.15, a * 0.8); });
    add(noise(9, 300), 0.45, swell(20)); [659, 880, 988].forEach((f, i) => tone(out, f, 0.012, t => swell(10 + i * 4, i * 2)(t) ** 4));
  } else if (kind === 'drone') {
    [[110, .18], [165, .1], [220, .07], [277.2, .035]].forEach(([f, a], i) => { tone(out, f, a, t => 0.6 + 0.4 * swell(13 + i * 3, i)(t)); tone(out, f + 0.3, a * 0.6); });
  } else if (kind === 'bowls') {
    add(noise(10, 200), 0.25); [[0, 196], [9, 262], [17, 220], [27, 294], [34, 196]].forEach(([at, f]) => strike(out, at, f, 0.16, 6));
  } else if (kind === 'music') {
    const chords = [[220, 261.6, 329.6, 440], [174.6, 220, 261.6, 349.2], [196, 261.6, 329.6, 392], [196, 246.9, 293.7, 392]];
    chords.forEach((ch, c) => ch.forEach((f, j) => {
      const env = (t: number) => { const d = ((t - c * 10 + LOOP) % LOOP) / 14; return d < 1 ? Math.sin(d * Math.PI) ** 2 : 0; };
      tone(out, f, 0.07 / (1 + j * 0.3), env); tone(out, f * 2 + 0.2, 0.012, env);
    }));
    [659.3, 523.3, 587.3, 440, 659.3, 784, 587.3, 493.9].forEach((f, i) => strike(out, i * 5 + 1.5, f, 0.035, 2));
  }
  return out;
}

const cache = new Map<string, Float32Array>();
const get = (k: string) => { let v = cache.get(k); if (!v) { v = synth(k); cache.set(k, v); } return v; };

function wav(parts: Int16Array[]) {
  const len = parts.reduce((a, p) => a + p.byteLength, 0), h = new DataView(new ArrayBuffer(44));
  const s = (o: number, t: string) => [...t].forEach((c, i) => h.setUint8(o + i, c.charCodeAt(0)));
  s(0, 'RIFF'); h.setUint32(4, 36 + len, true); s(8, 'WAVEfmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 1, true);
  h.setUint32(24, SR, true); h.setUint32(28, SR * 2, true); h.setUint16(32, 2, true); h.setUint16(34, 16, true); s(36, 'data'); h.setUint32(40, len, true);
  return URL.createObjectURL(new Blob([h.buffer, ...parts] as BlobPart[], { type: 'audio/wav' }));
}
export interface BedOptions { ambience: string; ambient: number; music: number; musicOn: boolean; fade: boolean }
/** A full-length background track (seconds). Returns null for pure silence. */
export function renderBed(o: BedOptions, seconds: number): string | null {
  const a = o.ambience === 'silence' ? 0 : (o.ambient / 100) ** 1.6, m = o.musicOn ? (o.music / 100) ** 1.6 : 0;
  if (!a && !m) return null;
  const mix = new Float32Array(N);
  if (a) { const src = get(o.ambience); let peak = 0.001; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(src[i])); for (let i = 0; i < N; i++) mix[i] += src[i] / peak * a * 0.6; }
  if (m) { const src = get('music'); for (let i = 0; i < N; i++) mix[i] += src[i] * m * 1.6; }
  const loop = new Int16Array(N); for (let i = 0; i < N; i++) loop[i] = Math.max(-1, Math.min(1, mix[i])) * 32767;
  const total = Math.ceil(seconds * SR), parts: Int16Array[] = [];
  for (let at = 0; at < total; at += N) parts.push(loop.subarray(0, Math.min(N, total - at)));
  if (o.fade) {
    const n = Math.min(SR * 6, Math.floor(total / 2));
    const head = parts[0].slice(); for (let i = 0; i < Math.min(n, head.length); i++) head[i] *= i / n; parts[0] = head;
    let left = n, p = parts.length - 1;
    while (left > 0 && p >= 0) { const t = parts[p].slice(), k = Math.min(left, t.length); for (let i = 0; i < k; i++) t[t.length - 1 - i] *= (n - left + i) / n; parts[p] = t; left -= k; p--; }
  }
  return wav(parts);
}
export { wav, SR };
