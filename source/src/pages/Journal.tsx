import { useEffect, useState } from 'react';
import { Plus, Trash2, Download, PenLine, Search } from 'lucide-react';
import { practice } from '../content';
import { deepPractice } from '../content/deep';
import { VoiceNote, Dictate } from '../components/Voice';
import { load, put, remove, save, uid, useTable, usePrefs, download, type Entry } from '../data/store';
import { go } from '../hooks/router';
import { Page, Row, Chips, Field } from '../components/ui';
import { date, stats } from '../utils/progress';

export const QUESTIONS = ['What did you experience?', 'What did you observe?', 'What did you feel?', 'What details were vivid?', 'What perspective changed?', 'What did you learn?', 'What can you apply in daily life?'];
export const DEEP_QUESTIONS = ['How relaxed do you feel?', 'What did you notice?', 'Did any thought or image stand out?', 'What answer or insight emerged?', 'What would you like to remember?'];
export const RELAXED = ['Not yet', 'A little', 'Quite', 'Very', 'Deeply'];
export const MOODS = ['Calm', 'Grateful', 'Joyful', 'Curious', 'Hopeful', 'Neutral', 'Tender', 'Unsettled'];
const textOf = (e: Entry) => [e.title, e.text, e.mood, ...e.tags, ...Object.values(e.answers)].join(' ').toLowerCase();
const toMarkdown = (rows: Entry[]) => rows.map(e => `# ${e.title}\n${date(e.created)}${e.mood ? ' · ' + e.mood : ''}${e.tags.length ? ' · ' + e.tags.join(', ') : ''}\n\n${Object.entries(e.answers).filter(([, a]) => a).map(([q, a]) => `**${q}**\n${a}`).join('\n\n')}\n\n${e.text}`).join('\n\n---\n\n');

export function Journal() {
  const rows = useTable('journal'), history = useTable('history') ?? [], selves = useTable('selves') ?? [], journeys = useTable('journeys') ?? [];
  const [tab, setTab] = useState('journal'); const [q, setQ] = useState(''); const [filter, setFilter] = useState('All');
  const match = (e: Entry) => filter === 'All' || (filter === 'Inner Dialogue' ? !!deepPractice(e.practiceId ?? '') : filter === 'PURE' ? e.practiceId === 'pure' : filter === 'Exploration' ? ['parallel', 'future', 'movies', 'domains'].includes(e.practiceId ?? '') : filter === 'Viewpointing' ? e.practiceId === 'viewpoint' : e.kind === 'belief');
  const shown = (rows ?? []).filter(e => match(e) && textOf(e).includes(q.toLowerCase()));
  const s = stats(history);
  return <Page title="Reality Journal" sub="Reflection · Insights · Integration" hero="journal" noBack
    right={<button className="icon-btn" aria-label="New entry" onClick={() => go('/journal/new')}><Plus /></button>}>
    <div className="segmented">{[['journal', 'Journal'], ['selves', 'My Selves'], ['insights', 'Insights']].map(([v, l]) => <button key={v} className={tab === v ? 'on' : ''} onClick={() => v === 'selves' ? go('/selves') : setTab(v)}>{l}</button>)}</div>
    {tab === 'journal' ? <>
      <label className="search"><Search size={18} /><input type="search" placeholder="Search entries" aria-label="Search entries" value={q} onChange={e => setQ(e.target.value)} /></label>
      <Chips label="Filter" value={filter} options={['All', 'Inner Dialogue', 'PURE', 'Exploration', 'Viewpointing', 'Beliefs'].map(x => [x, x] as const)} onChange={setFilter} />
      {shown.map(e => <Row key={e.id} image={e.practiceId ? practice(e.practiceId).art : 'journal'} title={e.title}
        meta={`${date(e.created)}${e.mood ? ' · ' + e.mood : ''}`} text={e.text || Object.values(e.answers).find(Boolean)} onClick={() => go('/journal/' + e.id)} />)}
      {rows && !shown.length && <p className="empty">{rows.length ? 'No entries match.' : 'A blank page, whenever you want one.'}</p>}
      <button className="btn gold big" onClick={() => go('/journal/new')}><PenLine size={20} />New Journal Entry</button>
      {!!rows?.length && <button className="btn" onClick={() => download('infinite-self-journal.md', toMarkdown(rows), 'text/markdown')}><Download size={16} />Export journal</button>}
    </> : <>
      <div className="card stats"><span><b>{rows?.length ?? 0}</b>reflections</span><span><b>{journeys.length}</b>journeys</span><span><b>{selves.length}</b>selves</span></div>
      <div className="card"><h3>Moods you recorded</h3>{MOODS.map(m => { const n = (rows ?? []).filter(e => e.mood === m).length; return n ? <div className="hbar" key={m}><span>{m}</span><i style={{ width: `${n / rows!.length * 100}%` }} /><b>{n}</b></div> : null; })}{!rows?.some(e => e.mood) && <p className="muted">Choose a mood when you write and it will show here.</p>}</div>
      <p className="muted center">{s.minutes} minutes practised so far.</p>
      <button className="btn" onClick={() => go('/progress')}>Full progress</button>
    </>}
  </Page>;
}

export function EntryPage({ id, query }: { id: string; query: URLSearchParams }) {
  const isNew = id === 'new';
  const rows = useTable('journal'), selves = useTable('selves') ?? [], history = useTable('history') ?? [];
  const [e, setE] = useState<Entry>(() => {
    const prompt = query.get('prompt');
    const q = query.get('q');
    return { id: uid(), created: Date.now(), updated: Date.now(), title: q || (query.get('title') ?? (prompt ? 'Reflection' : '')), answers: prompt ? { [prompt]: '' } : q ? { [q]: '' } : {},
      text: '', mood: '', tags: [], sessionId: query.get('session') ?? undefined, selfId: query.get('self') || undefined, practiceId: query.get('practice') ?? undefined, kind: 'reflection' };
  });
  const [all, setAll] = useState(!query.get('prompt'));
  const [tags, setTags] = useState('');
  useEffect(() => { const f = rows?.find(x => x.id === id); if (f) { setE(f); setTags(f.tags.join(', ')); } }, [rows, id]);
  const set = (p: Partial<Entry>) => setE(v => ({ ...v, ...p }));
  const deep = !!deepPractice(e.practiceId ?? '');
  const prefs = usePrefs();
  const rated = deep ? DEEP_QUESTIONS[0] : '';
  const questions = [...new Set([...Object.keys(e.answers), ...(all && e.kind === 'reflection' ? (deep ? DEEP_QUESTIONS : QUESTIONS) : [])])].filter(x => x !== rated);
  const submit = () => {
    put('journal', { ...e, title: e.title.trim() || 'Reflection', tags: tags.split(',').map(t => t.trim()).filter(Boolean), updated: Date.now() });
    const day = query.get('day'); if (day) save('is.program', { ...load('is.program', {}), [day]: true });
    go('/journal', true);
  };
  return <Page title={isNew ? 'New Reflection' : 'Reflection'} sub={query.get('session') ? 'Session complete. Writing is optional.' : date(e.created)} nav={false}>
    <Field label="Title" value={e.title} onChange={title => set({ title })} placeholder="My Confident Self" />
    <h3>Mood</h3><Chips label="Mood" value={e.mood} options={MOODS.map(m => [m, m] as const)} onChange={mood => set({ mood: mood === e.mood ? '' : mood })} />
    {deep && <><h3>{rated}</h3><Chips label={rated} value={e.answers[rated] ?? ''} options={RELAXED.map(m => [m, m] as const)} onChange={v => set({ answers: { ...e.answers, [rated]: v } })} /></>}
    {questions.map(q => <Field key={q} area label={q} value={e.answers[q] ?? ''} onChange={a => set({ answers: { ...e.answers, [q]: a } })} />)}
    {!all && <button className="link" onClick={() => setAll(true)}>Show all reflection questions</button>}
    <Field area label="Anything else" value={e.text} onChange={text => set({ text })} />
    <Dictate lang={prefs.lang === 'hi' ? 'hi-IN' : 'en-IN'} onText={t => setE(v => ({ ...v, text: v.text ? `${v.text} ${t}` : t }))} />
    <h3>Voice note</h3><VoiceNote value={e.voice} onChange={voice => set({ voice })} />
    <Field label="Tags (comma separated)" value={tags} onChange={setTags} placeholder="calm, work" />
    <label className="field"><span>Linked session</span><select value={e.sessionId ?? ''} onChange={x => { const h = history.find(h => h.id === x.target.value); set({ sessionId: h?.id, practiceId: h?.practiceId }); }}><option value="">None</option>{history.slice(0, 40).map(h => <option key={h.id} value={h.id}>{h.title} · {date(h.at)}</option>)}</select></label>
    <label className="field"><span>Linked self</span><select value={e.selfId ?? ''} onChange={x => set({ selfId: x.target.value || undefined })}><option value="">None</option>{selves.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
    <p className="muted">Saved only on this device.</p>
    <div className="sticky"><button className="btn gold big" onClick={submit}>Save reflection</button></div>
    {!isNew && <button className="btn danger" onClick={() => { if (confirm('Delete this entry? This cannot be undone.')) { remove('journal', e.id); go('/journal', true); } }}><Trash2 size={16} />Delete entry</button>}
    {isNew && <button className="link center" onClick={() => go('/', true)}>Skip reflection</button>}
  </Page>;
}

/* Guided written exercises: belief exploration, future self questions, movies of life. */
const SHEETS: Record<string, { title: string; art: string; practiceId: string; intro: string; questions: string[] }> = {
  belief: { title: 'Belief Exploration', art: 'belief', practiceId: 'belief', intro: 'Look for a view that is kinder and still believable. There is no need to force a positive statement.',
    questions: ['Current belief', 'Emotion connected to this belief', 'What supports it, and what does not?', 'Alternative interpretation', 'A more balanced belief I can actually believe', 'Reflection'] },
  future: { title: 'Ask Your Future Self', art: 'future', practiceId: 'future', intro: 'Answer as an older, wiser possible you. These are your own reflections, not predictions.',
    questions: ['How far ahead are you imagining?', 'What turned out to matter most?', 'What could I hold more lightly?', 'What should I begin now?', 'My own question, and the answer'] },
  movies: { title: 'Compare Two Films', art: 'movies', practiceId: 'movies', intro: 'Set an imagined life beside your present one.',
    questions: ['The other film: what happens in it?', 'What is better there?', 'What is harder there?', 'What would I not trade from my present film?', 'One lesson I can use'] },
};
export function Worksheet({ kind }: { kind: string }) {
  const s = SHEETS[kind] ?? SHEETS.belief;
  const [a, setA] = useState<Record<string, string>>({});
  return <Page title={s.title} hero={s.art} nav={false}>
    <p className="lead">{s.intro}</p>
    {s.questions.map(q => <Field key={q} area label={q} value={a[q] ?? ''} onChange={v => setA(x => ({ ...x, [q]: v }))} />)}
    <div className="sticky"><button className="btn gold big" disabled={!Object.values(a).some(Boolean)} onClick={() => {
      put('journal', { id: uid(), created: Date.now(), updated: Date.now(), title: s.title, answers: a, text: '', mood: '', tags: [kind], practiceId: s.practiceId, kind: kind === 'belief' ? 'belief' : 'worksheet' });
      go('/journal', true);
    }}>Save to journal</button></div>
  </Page>;
}
