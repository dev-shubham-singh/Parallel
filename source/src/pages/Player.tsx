import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronLeft, Flower2, Headphones, Pause, Play, RotateCcw, SkipBack, SkipForward, X, Volume2, AudioLines, Mic, EyeOff } from 'lucide-react';
import { art, AMBIENCES, GROUNDING, VOICES, VOICE_CLIPS } from '../content';
import { DEEP_EXTRA, DEEP_VOICES, LANGS, clean, deepPractice, type Lang } from '../content/deep';
import { load, put, save, setPrefs, uid, usePrefs, type Session } from '../data/store';
import { go } from '../hooks/router';
import { useSession, type SessionConfig } from '../audio/useSession';
import { fmt } from '../utils/progress';
import { Slider, Toggle } from '../components/ui';

export default function Player() {
  const cfg = useMemo(() => load<SessionConfig | null>('is.session', null), []);
  useEffect(() => { if (!cfg) go('/', true); }, [cfg]);
  return cfg ? <Running cfg={cfg} /> : null;
}

function Running({ cfg }: { cfg: SessionConfig }) {
  const s = useSession(cfg), prefs = usePrefs();
  const [sheet, setSheet] = useState(false);
  const [grounding, setGrounding] = useState(false);
  const [idle, setIdle] = useState(false);
  const [dark, setDark] = useState(false);
  const deep = !!deepPractice(cfg.practiceId);
  const lang: Lang = s.voice === 'd-hi' ? 'hi' : 'en';
  const [touch, setTouch] = useState(0);
  const sid = useMemo(() => uid(), []);
  const { tl, time } = s;
  const stage = tl ? Math.max(0, tl.stages.findIndex(m => time < m.end)) : 0;
  const mark = tl?.stages[stage];
  const cue = tl?.cues.find(c => time >= c.at - 0.2 && time <= c.at + c.dur + 1.5);
  const haptic = () => { if (prefs.haptics) navigator.vibrate?.(12); };

  useEffect(() => { setIdle(false); if (!s.playing || sheet) return; const t = setTimeout(() => setIdle(true), 9000); return () => clearTimeout(t); }, [s.playing, sheet, touch]);

  // Keep the screen on while visible (optional). Audio continues if the phone is locked.
  useEffect(() => {
    if (!prefs.keepAwake || !s.playing) return;
    let lock: any;
    const ask = () => (navigator as any).wakeLock?.request('screen').then((l: any) => lock = l).catch(() => {});
    ask(); const vis = () => !document.hidden && ask(); document.addEventListener('visibilitychange', vis);
    return () => { document.removeEventListener('visibilitychange', vis); lock?.release().catch(() => {}); };
  }, [prefs.keepAwake, s.playing]);

  // Remember the position, so a refresh or closed app can resume.
  const step = Math.floor(time / 5);
  useEffect(() => { if (tl && time > 20 && s.status === 'ready') save('is.progress', { at: time / tl.total }); }, [step]);

  const record = (completed: boolean): Session | null => {
    const seconds = Math.round(s.listened.current);
    if (!completed && seconds < 30) return null;
    const row: Session = { id: sid, at: Date.now(), practiceId: cfg.practiceId, title: cfg.title, seconds, completed, selfId: cfg.selfId, programDay: cfg.programDay };
    put('history', row);
    if (completed && cfg.programDay) save('is.program', { ...load('is.program', {}), [cfg.programDay]: true });
    return row;
  };
  useEffect(() => { if (s.status === 'done') { record(true); save('is.progress', null); go(`/journal/new?session=${sid}&practice=${cfg.practiceId}&self=${cfg.selfId ?? ''}&title=${encodeURIComponent(cfg.title)}&q=${encodeURIComponent(cfg.question ?? '')}`, true); } }, [s.status]);

  const exit = () => { s.pause(); const completed = !!tl && time > tl.total * 0.9; record(completed); if (completed) save('is.progress', null); go('/', true); };

  const ground = () => {
    s.fadeStop(); setSheet(false); setGrounding(true);
    const clips = VOICE_CLIPS[s.voice] ?? {};
    // A separate element, so the session position is kept.
    let i = 0;
    const lines = DEEP_EXTRA[s.voice]?.grounding ?? GROUNDING;
    const next = () => { const c = clips[lines[i++]]; if (!c) return; groundEl.src = `./audio/${s.voice}/${c[0]}.mp3`; groundEl.onended = () => setTimeout(next, 3000); groundEl.play().catch(() => {}); };
    next();
  };
  const resume = () => { groundEl.pause(); groundEl.onended = null; setGrounding(false); s.play(); };
  useEffect(() => () => { groundEl.pause(); groundEl.onended = null; }, []);

  const total = tl?.total ?? cfg.minutes * 60;
  const frac = Math.min(1, time / total), R = 118, C = 2 * Math.PI * R;
  const stageStart = (i: number) => tl ? s.seek(tl.stages[Math.max(0, Math.min(i, tl.stages.length - 1))].start) : undefined;

  return <main className={`player ${idle ? 'idle' : ''} ${dark ? 'dark' : ''} ${deep ? 'deep' : ''}`} onPointerDown={() => setTouch(t => t + 1)} onKeyDown={e => { if (e.code === 'Space' && (e.target as HTMLElement).tagName !== 'BUTTON') (s.playing ? s.pause : s.play)(); setTouch(t => t + 1); }}>
    <div className="player-bg" style={{ backgroundImage: `url(${art(cfg.art)})` }} />
    <div className="stars" aria-hidden="true" />
    <div className="motes" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${-i * 2.3}s`, animationDuration: `${18 + (i % 5) * 4}s` }} />)}</div>
    <div className="player-top">
      <button className="icon-btn" onClick={exit} aria-label="Exit session"><ChevronLeft /></button>
      <div><h1>{cfg.title}</h1><p className="kicker">{cfg.minutes} min{deep ? ` · ${lang === 'hi' ? 'Hinglish' : 'English'}` : ''} · {deep ? DEEP_VOICES[lang].label.split(' (')[0] : VOICES.find(v => v.id === s.voice)?.label}</p></div>
      <button className="icon-btn" onClick={exit} aria-label="Stop"><X /></button>
    </div>
    <div className="ring">
      <svg viewBox="0 0 260 260" role="progressbar" aria-label="Session progress" aria-valuenow={Math.round(frac * 100)} aria-valuemin={0} aria-valuemax={100}>
        <defs><linearGradient id="g"><stop stopColor="#8b5cf6" /><stop offset="1" stopColor="#f3cd8e" /></linearGradient></defs>
        <circle cx="130" cy="130" r={R} className="track" />
        <circle cx="130" cy="130" r={R} className="arc" strokeDasharray={C} strokeDashoffset={C * (1 - frac)} transform="rotate(-90 130 130)" />
        <circle cx={130 + R * Math.sin(frac * 2 * Math.PI)} cy={130 - R * Math.cos(frac * 2 * Math.PI)} r="7" className="knob" />
      </svg>
      <div className="ring-in">
        {s.status === 'loading' ? <p>Preparing your session…</p> : <>
          <small>STEP {stage + 1} / {tl?.stages.length}</small>
          <h2>{mark?.short}</h2>
          <span>{fmt(time / s.rate)} / {fmt(total / s.rate)}</span>
        </>}
      </div>
    </div>
    <ol className="stepper">{tl?.stages.map((m, i) => <li key={i} className={i < stage ? 'done' : i === stage ? 'now' : ''}><button onClick={() => stageStart(i)} aria-label={`Go to ${m.name}`}><i>{i < stage && <Check size={12} />}</i><span>{m.short}</span></button></li>)}</ol>
    <div className="card instruction" aria-live="polite">
      <Flower2 size={26} className="gold" strokeWidth={1.3} />
      <p>{prefs.captions && cue ? clean(cue.text) : mark?.instruction}</p>
    </div>
    {cfg.intention && stage === 0 && <p className="intention">“{cfg.intention}”</p>}
    {cfg.question && stage >= 2 && stage < (tl?.stages.length ?? 0) - 1 && <p className="intention">“{stage === 4 && tl?.stages.length === 6 ? 'What is important for me to understand right now?' : cfg.question}”</p>}
    {s.notice && <p className="note" role="status">{s.notice}</p>}
    <div className="chrome">
      <div className="pickers">
        {deep ? <label className="card"><Mic size={20} className="gold" /><span>Language<select value={lang} onChange={e => { const l = e.target.value as Lang; setPrefs({ lang: l }); s.setVoice(DEEP_VOICES[l].id); }}>{LANGS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></span></label>
          : <label className="card"><Mic size={20} className="gold" /><span>Voice<select value={s.voice} onChange={e => { setPrefs({ voice: e.target.value }); s.setVoice(e.target.value); }}>{VOICES.map(v => <option key={v.id} value={v.id}>{v.label}</option>)}</select></span></label>}
        <label className="card"><AudioLines size={20} className="gold" /><span>Ambience<select value={s.ambience} onChange={e => { setPrefs({ ambience: e.target.value }); s.setAmbience(e.target.value); }}>{AMBIENCES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></span></label>
      </div>
      <div className="transport">
        <button onClick={() => stageStart(stage - (time - (mark?.start ?? 0) < 5 ? 1 : 0))} aria-label="Previous stage"><SkipBack /></button>
        <button onClick={() => { haptic(); s.seek(time - 15 * s.rate); }} aria-label="Back 15 seconds" className="skip">−15</button>
        <button className="play" onClick={() => { haptic(); (s.playing ? s.pause : s.play)(); }} aria-label={s.playing ? 'Pause' : 'Play'} disabled={s.status === 'loading'}>{s.playing ? <Pause size={30} fill="currentColor" /> : <Play size={30} fill="currentColor" />}</button>
        <button onClick={() => { haptic(); s.seek(time + 15 * s.rate); }} aria-label="Forward 15 seconds" className="skip">+15</button>
        <button onClick={() => stageStart(stage + 1)} aria-label="Next stage"><SkipForward /></button>
      </div>
      <div className="extras">
        <button onClick={() => s.seek(0)}><RotateCcw size={20} />Restart</button>
        <button onClick={() => setSheet(true)}><Volume2 size={20} />Sound</button>
        <button onClick={() => setDark(true)}><EyeOff size={20} />Visuals off</button>
      </div>
    </div>
    {dark && <div className="dark-ctl">
      <button className="play-min" onClick={() => (s.playing ? s.pause : s.play)()} aria-label={s.playing ? 'Pause' : 'Play'}>{s.playing ? <Pause size={24} /> : <Play size={24} />}</button>
      <button className="link" onClick={() => setDark(false)}>Show visuals</button>
    </div>}
    <button className="ground-btn" onClick={ground}><Flower2 size={20} />Grounding</button>

    {sheet && <div className="sheet-wrap" onClick={() => setSheet(false)}><div className="sheet" role="dialog" aria-label="Sound settings" onClick={e => e.stopPropagation()}>
      <h3><Headphones size={18} /> Sound</h3>
      <Slider label="Narration volume" value={prefs.narration} min={0} max={100} step={5} onChange={v => setPrefs({ narration: v })} />
      <Slider label="Ambient volume" value={prefs.ambient} min={0} max={100} step={5} onChange={v => setPrefs({ ambient: v })} />
      <Toggle label="Background music" value={prefs.musicOn} onChange={v => setPrefs({ musicOn: v })} />
      <Slider label="Music volume" value={prefs.music} min={0} max={100} step={5} onChange={v => setPrefs({ music: v })} />
      <Slider label="Narration speed" value={prefs.rate} min={0.85} max={1.15} step={0.05} onChange={v => setPrefs({ rate: v })} format={v => `${v.toFixed(2)}×`} />
      <Toggle label="Fade in and out" value={prefs.fade} onChange={v => setPrefs({ fade: v })} />
      <Toggle label="Captions" value={prefs.captions} onChange={v => setPrefs({ captions: v })} />
      <p className="muted">Use your phone's side buttons for overall loudness.</p>
      <button className="btn gold" onClick={() => { setSheet(false); s.remix(); }}>Apply</button>
    </div></div>}

    {grounding && <div className="grounding" role="alertdialog" aria-label="Grounding">
      <h2>Come back to the room</h2>
      <ol><li>Open your eyes.</li><li>Notice the room around you.</li><li>Feel your feet on the floor, or your hands.</li><li>Name three objects you can see.</li><li>Take one comfortable breath.</li></ol>
      <p className="muted">Stay here as long as you like. If you feel unwell or distressed, stop for today and speak with someone you trust or a health professional.</p>
      <button className="btn gold big" onClick={exit}>End session</button>
      <button className="btn" onClick={resume}>I feel settled. Resume</button>
    </div>}
  </main>;
}
const groundEl = new Audio();
