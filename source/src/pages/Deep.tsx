import { useState } from 'react';
import { Shuffle as ShuffleIcon, Play, MessageCircleHeart, RefreshCw, Trash2 } from 'lucide-react';
import { art, AMBIENCES } from '../content';
import { DEEP, DEEP_VOICES, LANGS, clean, deepPractice } from '../content/deep';
import { load, save, setPrefs, usePrefs } from '../data/store';
import { go } from '../hooks/router';
import { Page, Chips, Field, Section, Toggle } from '../components/ui';
import { buildTimeline } from '../audio/timeline';
import { MODES, MODE_NOTE } from '../utils/shuffle';
import { getShuffle, setShuffle, upNext, reshuffle, startDeep, surprise } from './deep-launch';

export function LangPicker() {
  const { lang } = usePrefs();
  return <div className="lang" role="radiogroup" aria-label="Meditation language">{LANGS.map(([id, label]) =>
    <button key={id} role="radio" aria-checked={lang === id} className={lang === id ? 'on' : ''} onClick={() => setPrefs({ lang: id })}>{label}</button>)}</div>;
}

export function NextJourney() {
  const prefs = usePrefs();
  const [, redraw] = useState(0);
  const p = deepPractice(upNext())!;
  const minutes = p.durations.includes(prefs.duration) ? prefs.duration : p.duration;
  return <Section title="Your Next Inner Journey" more="All 15" to="/deep">
    <div className="journey" style={{ backgroundImage: `linear-gradient(rgba(9,7,24,.1), rgba(9,7,24,.95) 55%), url(${art(p.art)})` }}>
      <strong>{p.title}</strong><span>{p.blurb}</span>
      <small>{minutes} min · {prefs.lang === 'hi' ? 'Hinglish' : 'English'}</small>
      <div><button className="btn gold" onClick={() => startDeep(p.id)}><Play size={18} fill="currentColor" />Start</button>
        <button className="btn" onClick={() => { reshuffle(); redraw(n => n + 1); }}><RefreshCw size={16} />Shuffle Again</button></div>
    </div>
    <LangPicker />
    <button className="btn gold big surprise" onClick={surprise}><ShuffleIcon size={22} /><span>Surprise Me<small>Play random meditation</small></span></button>
    <button className="btn big" onClick={() => go('/inner')}><MessageCircleHeart size={22} />Talk to Your Inner Self</button>
  </Section>;
}

export function DeepLibrary() {
  const prefs = usePrefs();
  const [s, setS] = useState(getShuffle);
  const include = (id: string, on: boolean) => {
    const excluded = on ? s.excluded.filter(x => x !== id) : [...s.excluded, id];
    if (excluded.length >= DEEP.length) return;
    const n = { ...s, excluded, next: s.next === id && !on ? '' : s.next }; setS(n); setShuffle(n);
  };
  return <Page title="Deep Inner Dialogue" sub="15 guided experiences" hero="cosmos">
    <LangPicker />
    <button className="btn gold big surprise" onClick={surprise}><ShuffleIcon size={22} /><span>Surprise Me<small>Play random meditation</small></span></button>
    <button className="btn big" onClick={() => go('/inner')}><MessageCircleHeart size={22} />Talk to Your Inner Self</button>
    <h3>Shuffle mode</h3>
    <Chips label="Shuffle mode" value={prefs.shuffle} options={MODES} onChange={shuffle => setPrefs({ shuffle })} />
    <p className="muted">{MODE_NOTE[prefs.shuffle]}{prefs.shuffle === 'cycle' && ` ${s.played.length} heard in this cycle.`}</p>
    {DEEP.map((p, i) => <div key={p.id} className="card deep-item">
      <button className="deep-open" onClick={() => go('/deep/' + p.id)}>
        <img src={art(p.art)} alt="" loading="lazy" />
        <span className="row-main"><strong>{i + 1}. {p.title}</strong><span className="clamp">{p.blurb}</span><small>{p.duration} min{s.last === p.id ? ' · Last played' : ''}</small></span>
      </button>
      <Toggle label="Include in shuffle" value={!s.excluded.includes(p.id)} onChange={on => include(p.id, on)} />
    </div>)}
  </Page>;
}

export function DeepSetup({ id }: { id: string }) {
  const prefs = usePrefs();
  const p = deepPractice(id, DEEP_VOICES[prefs.lang].id) ?? DEEP[0];
  const [minutes, setMinutes] = useState(p.durations.includes(prefs.duration) ? prefs.duration : p.duration);
  const [variant, setVariant] = useState(p.variants?.[0].id ?? '');
  const [ambience, setAmbience] = useState(p.ambience);
  const [script, setScript] = useState(false);
  return <Page title={p.title} sub="Deep Inner Dialogue" hero={p.art} nav={false}>
    <p className="lead">{p.blurb}</p>
    <p className="note">Guided imagination and reflection. Images and thoughts that appear are your own mind at work, not verified messages. You can stop at any time.</p>
    <h3>Language</h3><LangPicker />
    <p className="muted">Voice: {DEEP_VOICES[prefs.lang].label}</p>
    <h3>Duration</h3><Chips label="Duration" value={minutes} options={p.durations.map(d => [d, `${d} min`] as const)} onChange={setMinutes} />
    {p.variants && <><h3>{p.variantLabel}</h3><Chips label={p.variantLabel!} value={variant} options={p.variants.map(x => [x.id, x.title] as const)} onChange={setVariant} /></>}
    <h3>Ambience</h3><Chips label="Ambience" value={ambience} options={AMBIENCES} onChange={setAmbience} />
    <button className="link" aria-expanded={script} onClick={() => setScript(!script)}>{script ? 'Hide' : 'Read'} the written script</button>
    {script && <div className="card script">{buildTimeline({ practice: p, minutes, variant, voice: DEEP_VOICES[prefs.lang].id, rate: 1, gap: prefs.gap }).cues.map((c, i) => <p key={i}>{clean(c.text)}</p>)}</div>}
    <div className="sticky"><button className="btn gold big" onClick={() => startDeep(p.id, { minutes, variant, ambience })}>Start {minutes} minute session</button></div>
  </Page>;
}

export function InnerSetup() {
  const prefs = usePrefs();
  const p = deepPractice('inner')!;
  const [q, setQ] = useState(p.variants![0].id);
  const [own, setOwn] = useState('');
  const [second, setSecond] = useState(true);
  const [hold, setHold] = useState(60);
  const [minutes, setMinutes] = useState(10);
  const [mine, setMine] = useState<string[]>(() => load('is.questions', []));
  const preset = p.variants!.filter(v => v.id !== 'custom');
  const question = q === 'custom' ? own.trim() : preset.find(v => v.id === q)!.title;
  const start = () => {
    if (q === 'custom' && !mine.includes(question)) save('is.questions', [question, ...mine].slice(0, 20));
    startDeep('inner', { minutes, variant: q, hold, question, title: 'Talk to Your Inner Self', stageIds: p.stages.map(s => s.id).filter(s => second || s !== 's4') });
  };
  return <Page title="Talk to Your Inner Self" sub="A question, then real quiet" hero="attention" nav={false}>
    <p className="note">No one else is speaking here. Thoughts, feelings and images that arise are your own, and nothing is treated as a verified message.</p>
    <h3>Choose your question</h3>
    <div className="qlist" role="radiogroup" aria-label="Question">{[...preset.map(v => [v.id, v.title]), ['custom', 'Write my own question']].map(([id, t]) =>
      <button key={id} role="radio" aria-checked={q === id} className={q === id ? 'chip on' : 'chip'} onClick={() => setQ(id)}>{t}</button>)}</div>
    {q === 'custom' && <>
      <Field area label="Your question" value={own} onChange={setOwn} placeholder="What would I like to understand?" />
      <p className="muted">The narrator invites you to repeat it in your own words. It is shown on screen, not read aloud.</p>
      {mine.map(m => <div key={m} className="mine"><button className="chip" onClick={() => setOwn(m)}>{m}</button>
        <button className="icon-btn" aria-label={`Delete question ${m}`} onClick={() => { const n = mine.filter(x => x !== m); setMine(n); save('is.questions', n); }}><Trash2 size={16} /></button></div>)}
    </>}
    <Toggle label="Add a second question" hint="What is important for you to understand right now?" value={second} onChange={setSecond} />
    <h3>Silent reflection</h3><Chips label="Reflection time" value={hold} options={[[30, '30 seconds'], [60, '60 seconds'], [90, '90 seconds']] as const} onChange={setHold} />
    <h3>Session length</h3><Chips label="Duration" value={minutes} options={p.durations.map(d => [d, `${d} min`] as const)} onChange={setMinutes} />
    <h3>Language</h3><LangPicker />
    <p className="muted">Voice: {DEEP_VOICES[prefs.lang].label}</p>
    <div className="sticky"><button className="btn gold big" disabled={!question} onClick={start}>Begin</button></div>
  </Page>;
}
