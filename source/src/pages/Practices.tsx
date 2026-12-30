import { useState } from 'react';
import { PRACTICES, practice, VOICES, AMBIENCES } from '../content';
import { usePrefs, setPrefs, useTable } from '../data/store';
import { go } from '../hooks/router';
import { Page, PracticeCard, Chips, Field, Row } from '../components/ui';
import { buildTimeline } from '../audio/timeline';
import { quickStart } from './player-launch';

export function Practices() {
  const [cat, setCat] = useState('All');
  const cats = ['All', ...PRACTICES.map(p => p.category)];
  return <Page title="Practices" sub="Find your way in" noBack>
    <Row image="cosmos" badge="New" title="Deep Inner Dialogue" meta="15 meditations · English and Hinglish" onClick={() => go('/deep')} />
    <Chips label="Category" value={cat} options={cats.map(c => [c, c] as const)} onChange={setCat} />
    {PRACTICES.filter(p => cat === 'All' || p.category === cat).map(p => <PracticeCard key={p.id} p={p} />)}
  </Page>;
}

export function Setup({ id, preset }: { id: string; preset?: string }) {
  const p = practice(id), prefs = usePrefs(), selves = (useTable('selves') ?? []).filter(s => !s.archived);
  const [minutes, setMinutes] = useState(p.durations.includes(prefs.duration) ? prefs.duration : p.duration);
  const [variant, setVariant] = useState(preset || p.variants?.[0].id || '');
  const [intention, setIntention] = useState('');
  const [selfId, setSelf] = useState('');
  const [script, setScript] = useState(false);
  const voice = VOICES.some(v => v.id === prefs.voice) ? prefs.voice : VOICES[0]?.id ?? 'heart';
  const v = p.variants?.find(x => x.id === variant);
  const start = () => quickStart({ practiceId: p.id, minutes, variant, intention, voice, ambience: prefs.ambience, art: p.art, selfId: selfId || undefined,
    title: v && variant !== 'custom' ? `${p.title}: ${v.title}` : p.title });
  return <Page title={p.title} sub={p.category} hero={p.art} nav={false}>
    <p className="lead">{p.blurb}</p>
    {p.id === 'domains' && <p className="note">An experiential and philosophical meditation. It is not a factual account of reality.</p>}
    {(p.id === 'pure' || p.id === 'parallel') && <p className="note">A practice of guided imagination and reflection. It does not claim to physically move you between universes.</p>}
    <h3>Duration</h3>
    <Chips label="Duration" value={minutes} options={p.durations.map(d => [d, `${d} min`] as const)} onChange={setMinutes} />
    {p.variants && <><h3>{p.variantLabel}</h3><Chips label={p.variantLabel!} value={variant} options={p.variants.map(x => [x.id, x.title] as const)} onChange={setVariant} /></>}
    {(p.custom || p.id === 'future') && <Field area label={p.id === 'future' ? 'A question you want to ask' : 'In your own words (optional)'} value={intention} onChange={setIntention}
      placeholder={p.id === 'future' ? 'What should I pay attention to now?' : 'I would like to explore…'} />}
    <h3>Voice</h3><Chips label="Voice" value={voice} options={VOICES.map(x => [x.id, x.label] as const)} onChange={x => setPrefs({ voice: x })} />
    <h3>Ambience</h3><Chips label="Ambience" value={prefs.ambience} options={AMBIENCES} onChange={x => setPrefs({ ambience: x })} />
    {selves.length > 0 && <label className="field"><span>Link to one of My Selves</span><select value={selfId} onChange={e => setSelf(e.target.value)}><option value="">None</option>{selves.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}
    <h3>Stages</h3>
    <ol className="stages card">{p.stages.map(s => <li key={s.id}><b>{s.name}</b><span>{s.instruction}</span></li>)}</ol>
    <button className="link" aria-expanded={script} onClick={() => setScript(!script)}>{script ? 'Hide' : 'Read'} the written script</button>
    {script && <div className="card script">{buildTimeline({ practice: p, minutes, variant, voice, rate: prefs.rate, gap: prefs.gap }).cues.map((c, i) => <p key={i}>{c.text}</p>)}</div>}
    {p.id === 'belief' && <button className="btn" onClick={() => go('/belief')}>Open the belief worksheet</button>}
    {p.id === 'future' && <button className="btn" onClick={() => go('/worksheet/future')}>Question and answer worksheet</button>}
    {p.id === 'movies' && <button className="btn" onClick={() => go('/worksheet/movies')}>Compare two films</button>}
    <div className="sticky"><button className="btn gold big" onClick={start}>Start {minutes} minute session</button></div>
  </Page>;
}
