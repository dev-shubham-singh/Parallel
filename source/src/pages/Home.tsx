import { ChartNoAxesColumn, Settings, Play, ChevronRight, Flower2, Layers, BookOpen, UserRound, Flame, CircleCheck } from 'lucide-react';
import { PRACTICES, practice, art } from '../content';
import { PROGRAM } from '../content/program';
import { load, usePrefs, useTable } from '../data/store';
import { go } from '../hooks/router';
import { stats, date } from '../utils/progress';
import { Nav, PracticeCard, Row, Section } from '../components/ui';
import { quickStart } from './player-launch';
import { NextJourney } from './Deep';
import type { SessionConfig } from '../audio/useSession';

const REFLECTIONS = ['What felt easy today?', 'Where did you meet something with patience?', 'Which version of you showed up this morning?',
  'What could you look at from one more side?', 'What is one thing you already have that you once wished for?', 'What would the calmest you do next?', 'What did you notice that you usually pass by?'];

export default function Home() {
  const history = useTable('history') ?? [], journal = useTable('journal') ?? [], prefs = usePrefs();
  const s = stats(history);
  const last = load<SessionConfig | null>('is.last', null);
  const at = load<{ at: number } | null>('is.progress', null)?.at ?? 0;
  const done = load<Record<number, boolean>>('is.program', {});
  const next = PROGRAM.find(d => !done[d.day]) ?? PROGRAM[0];
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const reflection = REFLECTIONS[Math.floor(Date.now() / 864e5) % REFLECTIONS.length];
  return <main className="page with-nav">
    <header className="home-hero" style={{ backgroundImage: `url(${art('hero')})` }}>
      <div className="bar">
        <button className="icon-btn" aria-label="Settings" onClick={() => go('/settings')}><Settings size={20} /></button>
        <button className="icon-btn" aria-label="Progress" onClick={() => go('/progress')}><ChartNoAxesColumn size={20} /></button>
      </div>
      <h1 className="logo">INFINITE SELF</h1>
      <p className="kicker">Guided meditation · Self exploration<br />Identity expansion</p>
    </header>
    <div className="body">
      <button className="btn gold big lift" onClick={() => go('/practice/pure')}><Play size={20} fill="currentColor" />Begin a Journey<ChevronRight size={20} /></button>
      <p className="welcome">{hello}{prefs.name ? `, ${prefs.name}` : ''}. Take your time.</p>
      <NextJourney />
      <div className="quad">
        {([['/practices', 'Practices', Flower2], ['/meditate', 'Journeys', Layers], ['/journal', 'Journal', BookOpen], ['/selves', 'My Selves', UserRound]] as const).map(([to, l, I]) =>
          <button key={to} className="card" onClick={() => go(to)}><I size={24} strokeWidth={1.4} />{l}</button>)}
      </div>
      {last && <Section title="Continue Last Session"><Row image={last.art} title={last.title} meta={at ? `${last.minutes} min · resume at ${Math.round(at * 100)}%` : `${last.minutes} min`} onClick={() => quickStart({ ...last, resume: at })} /></Section>}
      <Section title="Daily Practice" more="30 days" to="/program">
        <Row image={practice(next.practiceId ?? 'relax').art} badge={`Day ${next.day}`} title={next.title} meta={next.minutes ? `${next.minutes} min` : 'Reflection'} onClick={() => go('/program')} />
      </Section>
      <Section title="Core Practices" more="See all" to="/practices">{PRACTICES.filter(p => p.featured).map(p => <PracticeCard key={p.id} p={p} />)}</Section>
      <Section title="Explore Different Versions of Yourself">
        <div className="scroller">{practice('parallel').variants!.filter(v => v.id !== 'custom').map((v, i) =>
          <button key={v.id} className="tile" onClick={() => go(`/practice/parallel/${v.id}`)} style={{ backgroundImage: `url(${art(['city','future','home','mountain','emotion','beach','forest','domains','home','cosmos'][i])})` }}><span>{v.title}</span></button>)}</div>
      </Section>
      <Section title="Recommended Journeys">
        <div className="scroller">{['viewpoint','future','sensory','movies','domains'].map(id => { const p = practice(id); return <button key={id} className="tile" style={{ backgroundImage: `url(${art(p.art)})` }} onClick={() => go('/practice/' + id)}><span>{p.title}</span></button>; })}</div>
      </Section>
      <Section title="Your Practice">
        <button className="card stats" onClick={() => go('/progress')}>
          <span><Flame size={20} className="gold" /><b>{s.streak}</b>day streak</span><span><CircleCheck size={20} className="gold" /><b>{s.completed}</b>sessions</span><span><Flower2 size={20} className="gold" /><b>{s.minutes}</b>minutes</span>
        </button>
        <p className="muted center">Every visit counts. There is no catching up to do.</p>
      </Section>
      <Section title="Recent Journal Entries" more="Journal" to="/journal">
        {journal.slice(0, 2).map(e => <Row key={e.id} image={e.practiceId ? practice(e.practiceId).art : 'journal'} title={e.title} meta={date(e.created)} text={e.text || Object.values(e.answers)[0]} onClick={() => go('/journal/' + e.id)} />)}
        {!journal.length && <p className="empty">Your reflections will appear here.</p>}
      </Section>
      <Section title="Daily Reflection">
        <button className="card quote" onClick={() => go('/journal/new?prompt=' + encodeURIComponent(reflection))}><span>{reflection}</span><small>Write a reflection →</small></button>
      </Section>
    </div>
    <Nav />
  </main>;
}
