import { useCallback, useEffect, useRef, useState } from 'react';
import { practice as findPractice, art } from '../content';
import { getPrefs } from '../data/store';
import { buildTimeline, type Timeline } from './timeline';
import { renderNarration } from './narration';
import { renderBed, SR } from './ambience';

export interface SessionConfig { practiceId: string; minutes: number; variant: string; stageIds?: string[]; intention?: string;
  voice: string; ambience: string; title: string; art: string; selfId?: string; programDay?: number; hold?: number; question?: string; resume?: number }

/** Two <audio> elements created once; they are unlocked inside the tap that opens the player. */
const make = () => { const a = new Audio(); a.preload = 'auto'; a.setAttribute('playsinline', ''); return a; };
export const voiceEl = make(), bedEl = make();
let silentUrl = '';
export function unlockAudio() {
  if (!silentUrl) { const n = SR / 10, h = new Uint8Array(44 + n * 2), v = new DataView(h.buffer);
    [...'RIFF'].forEach((c, i) => h[i] = c.charCodeAt(0)); v.setUint32(4, 36 + n * 2, true); [...'WAVEfmt '].forEach((c, i) => h[8 + i] = c.charCodeAt(0));
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    [...'data'].forEach((c, i) => h[36 + i] = c.charCodeAt(0)); v.setUint32(40, n * 2, true); silentUrl = URL.createObjectURL(new Blob([h], { type: 'audio/wav' })); }
  for (const el of [voiceEl, bedEl]) { el.src = silentUrl; el.play().catch(() => {}); }
  try { (navigator as any).audioSession.type = 'playback'; } catch { /* Safari 16.4+ only */ }
}

export function useSession(cfg: SessionConfig) {
  const [tl, setTl] = useState<Timeline | null>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState<'loading' | 'ready' | 'done'>('loading');
  const [notice, setNotice] = useState('');
  const [mix, setMix] = useState(0);                 // bump to re-render audio after a settings change
  const [voice, setVoice] = useState(cfg.voice);
  const [ambience, setAmbience] = useState(cfg.ambience);
  const urls = useRef<{ voice?: string; bed?: string | null }>({});
  const listened = useRef(0);
  const last = useRef(0);
  const wantPlay = useRef(true);
  const rate = useRef(getPrefs().rate);
  const prevTotal = useRef(0);

  const play = useCallback(() => {
    wantPlay.current = true;
    delete voiceEl.dataset.fading; bedEl.volume = 1;
    voiceEl.playbackRate = rate.current;
    voiceEl.play().then(() => setPlaying(true)).catch(() => { setPlaying(false); setNotice('Tap play to begin.'); });
    if (urls.current.bed) { bedEl.currentTime = voiceEl.currentTime / rate.current; bedEl.play().catch(() => {}); }
  }, []);
  const pause = useCallback(() => { wantPlay.current = false; voiceEl.pause(); bedEl.pause(); setPlaying(false); }, []);

  // Build (or rebuild) the narration and background tracks.
  useEffect(() => {
    let dead = false;
    const prefs = getPrefs();
    const keep = prevTotal.current ? voiceEl.currentTime / prevTotal.current : cfg.resume ?? 0;
    setStatus('loading'); setNotice('');
    rate.current = prefs.rate;
    const timeline = buildTimeline({ practice: findPractice(cfg.practiceId, voice), hold: cfg.hold, minutes: cfg.minutes, variant: cfg.variant, stageIds: cfg.stageIds, voice, rate: prefs.rate, gap: prefs.gap });
    (async () => {
      const n = await renderNarration(timeline, voice, prefs.narration);
      await new Promise(r => setTimeout(r, 30));
      const bed = renderBed({ ambience, ambient: prefs.ambient, music: prefs.music, musicOn: prefs.musicOn, fade: prefs.fade }, cfg.minutes * 60);
      if (dead) { URL.revokeObjectURL(n.url); if (bed) URL.revokeObjectURL(bed); return; }
      const old = urls.current;
      urls.current = { voice: n.url, bed };
      prevTotal.current = timeline.total;
      voiceEl.pause(); bedEl.pause();
      voiceEl.src = n.url; voiceEl.defaultPlaybackRate = prefs.rate; voiceEl.playbackRate = prefs.rate;
      (voiceEl as any).preservesPitch = true;
      if (bed) bedEl.src = bed; else bedEl.removeAttribute('src');
      if (keep) voiceEl.addEventListener('loadedmetadata', () => { voiceEl.currentTime = keep * timeline.total; bedEl.currentTime = voiceEl.currentTime / prefs.rate; }, { once: true });
      if (old.voice) URL.revokeObjectURL(old.voice);
      if (old.bed) URL.revokeObjectURL(old.bed);
      setTl(timeline); setStatus('ready');
      if (n.missing) setNotice('Some narration could not load. The written words are shown instead.');
      if (wantPlay.current) play();
    })().catch(() => { if (!dead) setNotice('The audio could not be prepared. Check your connection and try again.'); });
    return () => { dead = true; };
  }, [cfg, voice, ambience, mix, play]);

  useEffect(() => {
    const mine = () => !!urls.current.voice && voiceEl.src === urls.current.voice;   // ignore the unlock blip
    const onTime = () => {
      if (!mine()) return;
      const t = voiceEl.currentTime;
      if (t > last.current && t - last.current < 5) listened.current += (t - last.current) / rate.current;
      last.current = t; setTime(t);
    };
    const onEnd = () => { if (!mine()) return; bedEl.pause(); setPlaying(false); setStatus('done'); };
    const onPause = () => { if (!mine() || voiceEl.ended || voiceEl.dataset.fading) return; bedEl.pause(); setPlaying(false); if (wantPlay.current) setNotice('Audio was interrupted. Tap play to continue.'); };
    const onVisible = () => { if (!document.hidden && mine() && wantPlay.current && voiceEl.paused && !voiceEl.ended) { setPlaying(false); setNotice('Audio was interrupted. Tap play to continue.'); } };
    document.addEventListener('visibilitychange', onVisible);
    const onPlay = () => { if (!mine()) return; setNotice(n => n.startsWith('Audio was') ? '' : n); setPlaying(true); if (urls.current.bed && bedEl.paused) bedEl.play().catch(() => {}); };
    voiceEl.addEventListener('timeupdate', onTime); voiceEl.addEventListener('ended', onEnd);
    voiceEl.addEventListener('pause', onPause); voiceEl.addEventListener('play', onPlay);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      voiceEl.removeEventListener('timeupdate', onTime); voiceEl.removeEventListener('ended', onEnd);
      voiceEl.removeEventListener('pause', onPause); voiceEl.removeEventListener('play', onPlay);
      voiceEl.pause(); bedEl.pause();
    };
  }, []);

  /** Stop narration at once and let the background fade where the browser allows volume changes (not iOS). */
  const fadeStop = useCallback(() => {
    wantPlay.current = false; voiceEl.dataset.fading = '1'; voiceEl.pause(); setPlaying(false);
    let v = 1;
    const timer = setInterval(() => {
      v = Math.max(0, v - 0.1); bedEl.volume = v;
      if (!v || bedEl.volume > 0.99 || !voiceEl.dataset.fading) { clearInterval(timer); if (voiceEl.dataset.fading) bedEl.pause(); bedEl.volume = 1; }
    }, 150);
  }, []);

  const seek = useCallback((t: number) => {
    if (!tl) return;
    const x = Math.max(0, Math.min(t, tl.total - 0.5));
    voiceEl.currentTime = x; last.current = x; setTime(x);
    if (urls.current.bed) bedEl.currentTime = x / rate.current;
  }, [tl]);

  // Lock screen / control centre
  useEffect(() => {
    if (!('mediaSession' in navigator) || !tl) return;
    const ms = navigator.mediaSession;
    ms.metadata = new MediaMetadata({ title: cfg.title, artist: 'Infinite Self', artwork: [{ src: new URL(art(cfg.art), location.href).href, sizes: '960x720', type: 'image/webp' }] });
    const set = (a: MediaSessionAction, f: MediaSessionActionHandler) => { try { ms.setActionHandler(a, f); } catch { /* unsupported */ } };
    set('play', play); set('pause', pause);
    set('seekbackward', () => seek(voiceEl.currentTime - 15 * rate.current));
    set('seekforward', () => seek(voiceEl.currentTime + 15 * rate.current));
    return () => (['play', 'pause', 'seekbackward', 'seekforward'] as MediaSessionAction[]).forEach(a => { try { ms.setActionHandler(a, null); } catch { /* */ } });
  }, [tl, cfg, play, pause, seek]);

  return { tl, time, playing, status, notice, play, pause, fadeStop, seek, rate: rate.current, listened,
    voice, setVoice, ambience, setAmbience, remix: () => setMix(m => m + 1) };
}
