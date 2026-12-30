import { useRef, useState } from 'react';
import { Download, Upload, Trash2, Volume2 } from 'lucide-react';
import { AMBIENCES, PREVIEW, VOICES, VOICE_CLIPS, practice } from '../content';
import { DEEP_EXTRA, DEEP_VOICES } from '../content/deep';
import { MODES, MODE_NOTE } from '../utils/shuffle';
import { LangPicker } from './Deep';
import { clearAll, download, exportData, importData, setPrefs, usePrefs, useTable } from '../data/store';
import { Page, Chips, Slider, Toggle, Field } from '../components/ui';
import { stats, date } from '../utils/progress';

export function Progress() {
  const history = useTable('history') ?? [], journal = useTable('journal') ?? [], journeys = useTable('journeys') ?? [];
  const s = stats(history), max = Math.max(10, ...s.week.map(d => d.minutes));
  const cats = Object.entries(history.reduce<Record<string, number>>((a, h) => { const c = practice(h.practiceId).category; a[c] = (a[c] ?? 0) + h.seconds / 60; return a; }, {})).sort((a, b) => b[1] - a[1]);
  return <Page title="Your Practice" sub="A record, not a score" hero="domains">
    <div className="card stats"><span><b>{s.minutes}</b>minutes</span><span><b>{s.completed}</b>completed</span><span><b>{s.streak}</b>day streak</span></div>
    <div className="card stats"><span><b>{journal.length}</b>reflections</span><span><b>{journeys.length}</b>saved journeys</span></div>
    <div className="card"><h3>This week (minutes)</h3>
      <div className="chart" role="img" aria-label={'Minutes per day: ' + s.week.map(d => d.minutes).join(', ')}>{s.week.map((d, i) => <div key={i}><b>{d.minutes || ''}</b><i style={{ height: `${d.minutes / max * 100}%` }} /><span>{d.label}</span></div>)}</div></div>
    <div className="card"><h3>Practice categories</h3>{cats.map(([c, m]) => <div className="hbar" key={c}><span>{c}</span><i style={{ width: `${m / cats[0][1] * 100}%` }} /><b>{Math.round(m)}m</b></div>)}{!cats.length && <p className="muted">Your first session will appear here.</p>}</div>
    <div className="card"><h3>Recent sessions</h3>{history.slice(0, 8).map(h => <p key={h.id} className="line"><span>{h.title}</span><small>{date(h.at)} · {Math.max(1, Math.round(h.seconds / 60))} min</small></p>)}</div>
  </Page>;
}

export function SettingsPage() {
  const p = usePrefs(), file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState(''); const [dl, setDl] = useState('');
  const preview = () => { const c = VOICE_CLIPS[p.voice]?.[PREVIEW]; if (c) { const a = new Audio(`./audio/${p.voice}/${c[0]}.mp3`); a.playbackRate = p.rate; a.play(); } };
  const [dl2, setDl2] = useState('');
  const deepVoice = DEEP_VOICES[p.lang].id;
  const offline = async (voice = p.voice, show = setDl) => {
    const ids = Object.values(VOICE_CLIPS[voice] ?? {}).map(c => c[0]);
    const cache = await caches.open('narration-v1'); let n = 0, fail = 0;
    for (let i = 0; i < ids.length; i += 8) {
      await Promise.all(ids.slice(i, i + 8).map(async id => { const u = `./audio/${voice}/${id}.mp3`; try { if (!(await cache.match(u))) await cache.add(u); } catch { fail++; } n++; }));
      show(`${Math.round(n / ids.length * 100)}%`);
    }
    show(fail ? `${fail} files failed. Try again.` : 'Ready offline ✓');
  };
  const reminder = () => {
    const [h, m] = p.reminder.split(':');
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//InfiniteSelf//EN', 'BEGIN:VEVENT', 'UID:infinite-self-daily', 'DTSTAMP:20260101T000000Z', `DTSTART:20270101T${h}${m}00`, 'DURATION:PT15M', 'RRULE:FREQ=DAILY', 'SUMMARY:A quiet moment with Infinite Self', 'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:Practice, if you would like to', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    download('infinite-self-reminder.ics', ics, 'text/calendar');
  };
  return <Page title="Settings" nav={false}>
    <Field label="Your name (for the welcome)" value={p.name} onChange={name => setPrefs({ name })} />
    <h2>Deep Inner Dialogue</h2>
    <h3>Language</h3><LangPicker />
    <p className="muted">Voice: {DEEP_VOICES[p.lang].label}. A neural voice, recorded in advance.</p>
    <button className="btn" onClick={() => { const c = VOICE_CLIPS[deepVoice]?.[DEEP_EXTRA[deepVoice].preview]; if (c) new Audio(`./audio/${deepVoice}/${c[0]}.mp3`).play(); }}><Volume2 size={16} />Hear this narrator</button>
    <button className="btn" onClick={() => offline(deepVoice, setDl2)}><Download size={16} />{dl2 || 'Save these meditations for offline use'}</button>
    <h3>Shuffle mode</h3><Chips label="Shuffle mode" value={p.shuffle} options={MODES} onChange={shuffle => setPrefs({ shuffle })} />
    <p className="muted">{MODE_NOTE[p.shuffle]}</p>
    <h2>Practice voice</h2>
    <Chips label="Voice" value={p.voice} options={VOICES.map(v => [v.id, v.label] as const)} onChange={voice => setPrefs({ voice })} />
    <p className="muted">{VOICES.find(v => v.id === p.voice)?.note}. Neural voices, recorded in advance.</p>
    <button className="btn" onClick={preview}><Volume2 size={16} />Hear this voice</button>
    <button className="btn" onClick={() => offline()}><Download size={16} />{dl || 'Save this voice for offline use'}</button>
    <Slider label="Narration speed" value={p.rate} min={0.85} max={1.15} step={0.05} onChange={rate => setPrefs({ rate })} format={v => `${v.toFixed(2)}×`} />
    <h3>Pause between sentences</h3><Chips label="Pause" value={p.gap} options={[[0.6, 'Short'], [1, 'Natural'], [1.8, 'Spacious']] as const} onChange={gap => setPrefs({ gap })} />
    <h2>Sound</h2>
    <Slider label="Narration volume" value={p.narration} min={0} max={100} step={5} onChange={narration => setPrefs({ narration })} />
    <h3>Default ambience</h3><Chips label="Ambience" value={p.ambience} options={AMBIENCES} onChange={ambience => setPrefs({ ambience })} />
    <Slider label="Ambient volume" value={p.ambient} min={0} max={100} step={5} onChange={ambient => setPrefs({ ambient })} />
    <Toggle label="Background music" value={p.musicOn} onChange={musicOn => setPrefs({ musicOn })} />
    <Slider label="Music volume" value={p.music} min={0} max={100} step={5} onChange={music => setPrefs({ music })} />
    <Toggle label="Fade in and out" value={p.fade} onChange={fade => setPrefs({ fade })} />
    <h2>Experience</h2>
    <h3>Theme</h3><Chips label="Theme" value={p.theme} options={[['cosmic', 'Cosmic'], ['midnight', 'Midnight'], ['dusk', 'Dusk']] as const} onChange={theme => setPrefs({ theme })} />
    <h3>Default session length</h3><Chips label="Default length" value={p.duration} options={[[0, 'Per practice'], [5, '5'], [10, '10'], [15, '15'], [20, '20'], [25, '25'], [30, '30'], [40, '40']] as const} onChange={duration => setPrefs({ duration })} />
    <Toggle label="Captions" value={p.captions} onChange={captions => setPrefs({ captions })} />
    <Toggle label="Reduce motion" value={p.reducedMotion} onChange={reducedMotion => setPrefs({ reducedMotion })} />
    <Toggle label="Keep screen awake" value={p.keepAwake} onChange={keepAwake => setPrefs({ keepAwake })} />
    <Toggle label="Haptic feedback" hint="Not available in iPhone Safari" value={p.haptics} onChange={haptics => setPrefs({ haptics })} />
    <h2>Daily reminder</h2>
    <p className="muted">A web app without a server cannot send timed notifications, so this adds a gentle daily event to your calendar.</p>
    <label className="field"><span>Time</span><input type="time" value={p.reminder} onChange={e => setPrefs({ reminder: e.target.value })} /></label>
    <button className="btn" disabled={!p.reminder} onClick={reminder}>Add to calendar</button>
    <h2>Your data</h2>
    <button className="btn" onClick={async () => download(`infinite-self-backup-${new Date().toISOString().slice(0, 10)}.json`, await exportData())}><Download size={16} />Export backup (JSON)</button>
    <button className="btn" onClick={() => file.current?.click()}><Upload size={16} />Import backup</button>
    <input ref={file} type="file" accept="application/json,.json" hidden onChange={async e => { const f = e.target.files?.[0]; if (!f) return; try { await importData(await f.text()); setMsg('Backup imported.'); } catch (x) { setMsg((x as Error).message); } e.target.value = ''; }} />
    <button className="btn danger" onClick={async () => { if (confirm('Erase every journal entry, journey, self and setting on this device? This cannot be undone.')) { await clearAll(); setMsg('All local data cleared.'); } }}><Trash2 size={16} />Clear local data</button>
    {msg && <p className="note" role="status">{msg}</p>}
    <h2>Privacy</h2><p className="muted">Everything you write stays in this browser on this device. There is no account, no server and no analytics. Clearing Safari's website data removes it, so export a backup now and then.</p>
    <h2>About</h2><p className="muted">Infinite Self 1.0. Guided imagination and reflection, inspired by ideas in Frederick E. Dodson's “Parallel Universes of Infinite Self”. All narration is original. This is an independent personal project, not affiliated with the author. Parallel realities are treated as a philosophical idea, not verified science. It is not medical or psychological treatment. Do not use it while driving or operating machinery, and stop if it leaves you distressed or disconnected.</p>
    <p className="muted">Voices: Kokoro-82M neural text-to-speech (Apache 2.0). Artwork and ambience: generated for this app.</p>
  </Page>;
}
