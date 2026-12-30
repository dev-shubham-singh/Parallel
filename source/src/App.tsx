import { lazy, Suspense, useEffect } from 'react';
import { usePrefs } from './data/store';
import { useRoute } from './hooks/router';
import Home from './pages/Home';
import { Practices, Setup } from './pages/Practices';
import Player from './pages/Player';
import { DeepLibrary, DeepSetup, InnerSetup } from './pages/Deep';
import { Meditate, Builder, Program } from './pages/Meditate';
import { Journal, EntryPage, Worksheet } from './pages/Journal';
import { Selves, SelfPage } from './pages/Selves';
const Progress = lazy(() => import('./pages/More').then(m => ({ default: m.Progress })));
const SettingsPage = lazy(() => import('./pages/More').then(m => ({ default: m.SettingsPage })));

export default function App() {
  const route = useRoute(), prefs = usePrefs();
  useEffect(() => { document.documentElement.dataset.theme = prefs.theme; document.documentElement.classList.toggle('calm', prefs.reducedMotion); }, [prefs.theme, prefs.reducedMotion]);
  useEffect(() => { window.scrollTo(0, 0); }, [route]);
  const [path, qs] = route.split('?');
  const [, a, b, c] = path.split('/');
  const query = new URLSearchParams(qs);
  const page = () => {
    switch (a) {
      case 'practices': return <Practices />;
      case 'practice': return <Setup key={path} id={b} preset={c} />;
      case 'meditate': return <Meditate />;
      case 'builder': return <Builder key={path} id={b} day={Number(query.get('day')) || undefined} />;
      case 'program': return <Program />;
      case 'player': return <Player />;
      case 'deep': return b ? <DeepSetup key={b} id={b} /> : <DeepLibrary />;
      case 'inner': return <InnerSetup />;
      case 'journal': return b ? <EntryPage key={route} id={b} query={query} /> : <Journal />;
      case 'belief': return <Worksheet key="belief" kind="belief" />;
      case 'worksheet': return <Worksheet key={b} kind={b} />;
      case 'selves': return b ? <SelfPage key={route} id={b} query={query} /> : <Selves />;
      case 'progress': return <Progress />;
      case 'settings': return <SettingsPage />;
      default: return <Home />;
    }
  };
  return <Suspense fallback={<main className="page" />}>{page()}</Suspense>;
}
