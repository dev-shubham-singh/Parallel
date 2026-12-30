import { useEffect, useState } from 'react';
import { Plus, Archive, Trash2, ArchiveRestore } from 'lucide-react';
import { practice } from '../content';
import { put, remove, uid, useTable, type Self } from '../data/store';
import { go } from '../hooks/router';
import { Page, Row, Field, ArtPicker, Section } from '../components/ui';
import { date } from '../utils/progress';

const EXAMPLES = [['My Confident Self', 'city'], ['My Successful Self', 'mountain'], ['My Peaceful Self', 'beach'], ['My Physically Powerful Self', 'future'], ['My Future Wise Self', 'cosmos']];
const FIELDS: [keyof Self, string][] = [['characteristics', 'Characteristics'], ['emotions', 'Emotional qualities'], ['environment', 'Environment'], ['habits', 'Habits'], ['perspective', 'Perspective'], ['lessons', 'Lessons']];
const blank = (name = '', a = 'future'): Self => ({ id: uid(), created: Date.now(), updated: Date.now(), name, description: '', art: a, characteristics: '', emotions: '', environment: '', habits: '', perspective: '', lessons: '', archived: false });

export function Selves() {
  const rows = useTable('selves'); const [showArchived, setShow] = useState(false);
  const shown = (rows ?? []).filter(s => s.archived === showArchived);
  return <Page title="My Selves" sub="Versions you have imagined" hero="parallel" noBack right={<button className="icon-btn" aria-label="New self" onClick={() => go('/selves/new')}><Plus /></button>}>
    <p className="note">These are imaginative self-exploration profiles. They are not claims that a separate version of you has been verified.</p>
    {shown.map(s => <Row key={s.id} image={s.art} title={s.name} meta={date(s.updated)} text={s.description} onClick={() => go('/selves/' + s.id)} />)}
    {rows && !shown.length && <p className="empty">{showArchived ? 'Nothing archived.' : 'Begin with one of these, or create your own.'}</p>}
    {!showArchived && <div className="chips wrap">{EXAMPLES.filter(([n]) => !rows?.some(s => s.name === n)).map(([n, a]) => <button key={n} className="chip" onClick={() => go(`/selves/new?name=${encodeURIComponent(n)}&art=${a}`)}>+ {n}</button>)}</div>}
    <button className="btn gold big" onClick={() => go('/selves/new')}><Plus size={20} />Create a self</button>
    {rows?.some(s => s.archived) && <button className="link center" onClick={() => setShow(!showArchived)}>{showArchived ? 'Show active' : 'Show archived'}</button>}
  </Page>;
}

export function SelfPage({ id, query }: { id: string; query: URLSearchParams }) {
  const isNew = id === 'new';
  const rows = useTable('selves'), history = useTable('history') ?? [], journal = useTable('journal') ?? [];
  const [s, setS] = useState<Self>(() => blank(query.get('name') ?? '', query.get('art') ?? 'future'));
  const [edit, setEdit] = useState(isNew);
  useEffect(() => { const f = rows?.find(x => x.id === id); if (f) { setS(f); setEdit(false); } else if (isNew) setEdit(true); }, [rows, id]);
  const set = (p: Partial<Self>) => setS(v => ({ ...v, ...p }));
  if (edit) return <Page title={isNew ? 'New Self' : 'Edit Self'} nav={false}>
    <Field label="Name" value={s.name} onChange={name => set({ name })} placeholder="My Peaceful Self" />
    <Field area label="Description" value={s.description} onChange={description => set({ description })} />
    {FIELDS.map(([k, l]) => <Field key={k} area label={l} value={s[k] as string} onChange={v => set({ [k]: v })} />)}
    <h3>Visual cover</h3><ArtPicker value={s.art} onChange={a => set({ art: a })} />
    <div className="sticky"><button className="btn gold big" onClick={() => { const n = { ...s, name: s.name.trim() || 'Unnamed Self', updated: Date.now() }; put('selves', n); setS(n); setEdit(false); if (isNew) go('/selves/' + n.id, true); }}>Save</button></div>
  </Page>;
  const sessions = history.filter(h => h.selfId === s.id), notes = journal.filter(j => j.selfId === s.id);
  return <Page title={s.name} hero={s.art}>
    {s.description && <p className="lead">{s.description}</p>}
    {FIELDS.map(([k, l]) => s[k] ? <div key={k} className="card"><h3>{l}</h3><p className="pre">{s[k] as string}</p></div> : null)}
    <button className="btn gold big" onClick={() => go('/practice/parallel/custom')}>Explore this self</button>
    <p className="muted center">Choose “Link to one of My Selves” before you start.</p>
    <Section title="Associated sessions">{sessions.map(h => <Row key={h.id} image={practice(h.practiceId).art} title={h.title} meta={`${date(h.at)} · ${Math.round(h.seconds / 60)} min`} onClick={() => go('/practice/' + h.practiceId)} />)}{!sessions.length && <p className="empty">None yet.</p>}</Section>
    <Section title="Journal entries">{notes.map(n => <Row key={n.id} title={n.title} meta={date(n.created)} onClick={() => go('/journal/' + n.id)} />)}
      <button className="btn" onClick={() => go(`/journal/new?self=${s.id}&title=${encodeURIComponent(s.name)}`)}>Write about this self</button></Section>
    <button className="btn" onClick={() => setEdit(true)}>Edit</button>
    <button className="btn" onClick={() => { put('selves', { ...s, archived: !s.archived }); go('/selves', true); }}>{s.archived ? <ArchiveRestore size={16} /> : <Archive size={16} />}{s.archived ? 'Restore' : 'Archive'}</button>
    <button className="btn danger" onClick={() => { if (confirm(`Delete “${s.name}”? This cannot be undone.`)) { remove('selves', s.id); go('/selves', true); } }}><Trash2 size={16} />Delete</button>
  </Page>;
}
