import { useEffect, useState } from 'react';
import { Plus, Trash2, Play } from 'lucide-react';
import { PRACTICES, practice, VOICES, AMBIENCES } from '../content';
import { PROGRAM, WEEKS, type Day } from '../content/program';
import { load, put, remove, save, uid, useTable, usePrefs, type Journey } from '../data/store';
import { go } from '../hooks/router';
import { Page, Row, Section, Chips, Field, ArtPicker } from '../components/ui';
import { quickStart } from './player-launch';

export const journeyConfig = (j: Journey) => ({ practiceId: j.practiceId, minutes: j.minutes, variant: j.variant, stageIds: j.stages,
  intention: [j.identity, j.intention].filter(Boolean).join('. '), voice: j.voice, ambience: j.ambience, art: j.art, title: j.name });

export function Meditate() {
  const journeys = useTable('journeys') ?? [], prefs = usePrefs();
  const quick = (id: string, minutes: number) => { const p = practice(id); quickStart({ practiceId: id, minutes, variant: p.variants?.[0].id ?? '', voice: prefs.voice, ambience: prefs.ambience, art: p.art, title: p.title }); };
  return <Page title="Meditate" sub="Begin now, or build your own" noBack hero="mountain">
    <Section title="Quick start">
      <div className="quad">{([['zero', 5], ['zero', 10], ['attention', 5], ['pure', 20]] as const).map(([id, m]) =>
        <button key={id + m} className="card" onClick={() => quick(id, m)}><Play size={20} /><span>{practice(id).title.replace(' Technique', '').replace(' Training', '')}</span><small>{m} min</small></button>)}</div>
    </Section>
    <button className="btn gold big" onClick={() => go('/builder')}><Plus size={20} />Create a custom journey</button>
    <Row image="portal" title="30-Day Guided Path" meta="Four weeks, at your own pace" onClick={() => go('/program')} />
    <Section title="Saved journeys">
      {journeys.map(j => <Row key={j.id} image={j.art} title={j.name} meta={`${practice(j.practiceId).title} · ${j.minutes} min`} onClick={() => go('/builder/' + j.id)} />)}
      {!journeys.length && <p className="empty">Journeys you save will wait here.</p>}
    </Section>
  </Page>;
}

const blank = (): Journey => ({ id: uid(), created: Date.now(), name: '', practiceId: 'pure', variant: 'confidence', identity: '', art: 'cosmos', voice: 'heart', ambience: 'cosmic', minutes: 15, stages: [], intention: '' });

export function Builder({ id, day }: { id?: string; day?: number }) {
  const prefs = usePrefs();
  const [j, setJ] = useState<Journey>(() => ({ ...blank(), voice: prefs.voice, ambience: prefs.ambience }));
  const journeys = useTable('journeys');
  const [saved, setSaved] = useState(false);
  useEffect(() => { const found = journeys?.find(x => x.id === id); if (found) setJ(found); }, [journeys, id]);
  const set = (p: Partial<Journey>) => { setSaved(false); setJ(v => ({ ...v, ...p })); };
  const p = practice(j.practiceId);
  const stages = j.stages.length ? j.stages : p.stages.map(s => s.id);
  const named = { ...j, stages, name: j.name.trim() || `${p.title} journey` };
  return <Page title={id ? 'Your Journey' : 'Journey Builder'} sub="Shape it your way" nav={false}>
    <Field label="Name" value={j.name} onChange={name => set({ name })} placeholder="Evening calm" />
    <label className="field"><span>Meditation category</span><select value={j.practiceId} onChange={e => { const n = practice(e.target.value); set({ practiceId: n.id, variant: n.variants?.[0].id ?? '', stages: [], minutes: n.duration }); }}>{PRACTICES.map(x => <option key={x.id} value={x.id}>{x.category}</option>)}</select></label>
    {p.variants && <><h3>{p.variantLabel}</h3><Chips label={p.variantLabel!} value={j.variant} options={p.variants.map(x => [x.id, x.title] as const)} onChange={variant => set({ variant })} /></>}
    <Field label="Preferred identity or experience" value={j.identity} onChange={identity => set({ identity })} placeholder="Someone who speaks with ease" />
    <Field area label="Personal intentions" value={j.intention} onChange={intention => set({ intention })} />
    <h3>Duration</h3><Chips label="Duration" value={j.minutes} options={p.durations.map(d => [d, `${d} min`] as const)} onChange={minutes => set({ minutes })} />
    <h3>Stages</h3>
    <div className="card checks">{p.stages.map(s => <label key={s.id}><input type="checkbox" checked={stages.includes(s.id)} onChange={e => { const next = p.stages.map(x => x.id).filter(x => x === s.id ? e.target.checked : stages.includes(x)); if (next.length) set({ stages: next }); }} />{s.name}</label>)}</div>
    <h3>Narrator</h3><Chips label="Narrator" value={j.voice} options={VOICES.map(v => [v.id, v.label] as const)} onChange={voice => set({ voice })} />
    <h3>Ambience</h3><Chips label="Ambience" value={j.ambience} options={AMBIENCES} onChange={ambience => set({ ambience })} />
    <h3>Background environment</h3><ArtPicker value={j.art} onChange={a => set({ art: a })} />
    <h3>Preview</h3>
    <div className="preview" style={{ backgroundImage: `url(./art/${j.art}.webp)` }}><strong>{named.name}</strong><span>{p.title} · {j.minutes} min · {VOICES.find(v => v.id === j.voice)?.label} · {AMBIENCES.find(a => a[0] === j.ambience)?.[1]}</span><span>{p.stages.filter(s => stages.includes(s.id)).map(s => s.short).join(' → ')}</span></div>
    <button className="btn" onClick={() => { put('journeys', named); setJ(named); setSaved(true); }}>{saved ? 'Saved ✓' : 'Save journey'}</button>
    {id && <button className="btn danger" onClick={() => { if (confirm('Delete this journey?')) { remove('journeys', id); go('/meditate', true); } }}><Trash2 size={16} />Delete</button>}
    <div className="sticky"><button className="btn gold big" onClick={() => quickStart({ ...journeyConfig(named), programDay: day })}>Start journey</button></div>
  </Page>;
}

export function Program() {
  const prefs = usePrefs();
  const [done, setDone] = useState<Record<number, boolean>>(() => load('is.program', {}));
  const [order, setOrder] = useState<number[]>(() => load('is.order', PROGRAM.map(d => d.day)));
  const toggle = (day: number) => { const n = { ...done, [day]: !done[day] }; setDone(n); save('is.program', n); };
  const later = (i: number) => { const n = [...order]; [n[i], n[i + 1]] = [n[i + 1], n[i]]; setOrder(n); save('is.order', n); };
  const open = (d: Day) => {
    if (d.journal) return go(`/journal/new?prompt=${encodeURIComponent(d.journal)}&day=${d.day}`);
    if (d.builder) return go('/builder?day=' + d.day);
    const p = practice(d.practiceId!);
    quickStart({ practiceId: p.id, minutes: d.minutes!, variant: d.variant || p.variants?.[0].id || '', voice: prefs.voice, ambience: prefs.ambience, art: p.art, title: d.title, programDay: d.day });
  };
  return <Page title="30-Day Path" sub={`${Object.values(done).filter(Boolean).length} of 30 explored`} hero="portal">
    <p className="muted">Skip, repeat or reorder days as you like. Nothing is locked and nothing expires.</p>
    {order.map((n, i) => { const d = PROGRAM.find(x => x.day === n)!; return <div key={n}>
      {i % 7 === 0 && i < 28 && <h2>Week {i / 7 + 1} · {WEEKS[i / 7]}</h2>}
      <div className={`card day ${done[n] ? 'done' : ''}`}>
        <button className="check" aria-label={`Mark day ${n} ${done[n] ? 'not done' : 'done'}`} aria-pressed={!!done[n]} onClick={() => toggle(n)}>{done[n] ? '✓' : n}</button>
        <button className="day-main" onClick={() => open(d)}><strong>{d.title}</strong><small>Day {n} · {d.minutes ? `${d.minutes} min` : d.builder ? 'Build your own' : 'Reflection'}</small></button>
        {i < order.length - 1 && <button className="later" onClick={() => later(i)} aria-label={`Move day ${n} later`}>↓</button>}
      </div></div>; })}
    <button className="btn" onClick={() => { setOrder(PROGRAM.map(d => d.day)); save('is.order', PROGRAM.map(d => d.day)); }}>Restore original order</button>
  </Page>;
}
