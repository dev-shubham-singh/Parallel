import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Home, Layers, Flower2, BookOpen, UserRound, Play } from 'lucide-react';
import { art, ART, type Practice } from '../content';
import { back, go } from '../hooks/router';

export function Page({ title, sub, hero, right, children, nav = true, noBack = false }:
  { title: string; sub?: string; hero?: string; right?: ReactNode; children: ReactNode; nav?: boolean; noBack?: boolean }) {
  return <main className={`page ${nav ? 'with-nav' : ''}`}>
    <header className={hero ? 'head hero' : 'head'} style={hero ? { backgroundImage: `url(${art(hero)})` } : undefined}>
      <div className="bar">
        {noBack ? <span className="icon-gap" /> : <button className="icon-btn" onClick={back} aria-label="Back"><ChevronLeft /></button>}
        <span className="icon-gap">{right}</span>
      </div>
      <div className="titles"><h1>{title}</h1>{sub && <p className="kicker">{sub}</p>}</div>
    </header>
    <div className="body">{children}</div>
    {nav && <Nav />}
  </main>;
}
const TABS = [['/', 'Home', Home], ['/practices', 'Practices', Layers], ['/meditate', 'Meditate', Flower2], ['/journal', 'Journal', BookOpen], ['/selves', 'My Selves', UserRound]] as const;
export function Nav() {
  const here = '/' + (location.hash.slice(2).split('/')[0] ?? '');
  return <nav className="tabs" aria-label="Main">{TABS.map(([to, label, Icon]) =>
    <button key={to} className={here === to || (to === '/practices' && here === '/practice') ? 'on' : ''} aria-current={here === to ? 'page' : undefined} onClick={() => go(to)}>
      <Icon size={22} strokeWidth={1.6} /><span>{label}</span></button>)}</nav>;
}
export function Section({ title, more, to, children }: { title: string; more?: string; to?: string; children: ReactNode }) {
  return <section><div className="sec-head"><h2>{title}</h2>{more && <button className="link" onClick={() => go(to!)}>{more} →</button>}</div>{children}</section>;
}
export function Row({ image, title, meta, text, onClick, badge, children }:
  { image?: string; title: string; meta?: string; text?: string; onClick: () => void; badge?: string; children?: ReactNode }) {
  return <button className="card row" onClick={onClick}>
    {image && <img src={art(image)} alt="" loading="lazy" />}
    <span className="row-main">{badge && <em className="badge">{badge}</em>}<strong>{title}</strong>{meta && <small>{meta}</small>}{text && <span className="clamp">{text}</span>}{children}</span>
    <ChevronRight size={18} className="gold" />
  </button>;
}
export function PracticeCard({ p }: { p: Practice }) {
  return <button className="card practice" onClick={() => go('/practice/' + p.id)}>
    <img src={art(p.art)} alt="" loading="lazy" />
    <span className="row-main">{p.id === 'pure' && <em className="badge">Featured</em>}<strong>{p.title}</strong><span className="clamp">{p.blurb}</span>
      <span className="pills">{p.durations.slice(0, 3).map(d => <i key={d} className={d === p.duration ? 'on' : ''}>{d} min</i>)}</span></span>
    <span className="play-dot"><Play size={16} fill="currentColor" /></span>
  </button>;
}
export function Chips<T extends string | number>({ value, options, onChange, label }: { value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void; label: string }) {
  return <div className="chips" role="radiogroup" aria-label={label}>{options.map(([v, text]) =>
    <button key={v} role="radio" aria-checked={v === value} className={v === value ? 'chip on' : 'chip'} onClick={() => onChange(v)}>{text}</button>)}</div>;
}
export function Field({ label, value, onChange, area, placeholder }: { label: string; value: string; onChange: (v: string) => void; area?: boolean; placeholder?: string }) {
  return <label className="field"><span>{label}</span>
    {area ? <textarea rows={3} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} />
      : <input value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} />}</label>;
}
export function ArtPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return <div className="art-picker" role="radiogroup" aria-label="Cover image">{ART.map(a =>
    <button key={a} role="radio" aria-checked={a === value} aria-label={a} className={a === value ? 'on' : ''} onClick={() => onChange(a)}><img src={art(a)} alt="" loading="lazy" /></button>)}</div>;
}
export function Slider({ label, value, min, max, step = 1, onChange, format }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; format?: (v: number) => string }) {
  return <label className="slider"><span>{label}<b>{format ? format(value) : value}</b></span><input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(+e.target.value)} /></label>;
}
export function Toggle({ label, value, onChange, hint }: { label: string; value: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return <button className="toggle" role="switch" aria-checked={value} onClick={() => onChange(!value)}><span>{label}{hint && <small>{hint}</small>}</span><i className={value ? 'on' : ''} /></button>;
}
