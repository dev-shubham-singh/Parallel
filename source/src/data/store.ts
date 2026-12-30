import { useEffect, useState, useSyncExternalStore } from 'react';

export interface Prefs {
  voice: string; rate: number; gap: number; narration: number; ambient: number; music: number; ambience: string;
  musicOn: boolean; fade: boolean; duration: number; haptics: boolean; theme: 'cosmic' | 'midnight' | 'dusk';
  reducedMotion: boolean; captions: boolean; keepAwake: boolean; reminder: string; name: string;
  lang: 'en' | 'hi'; shuffle: 'cycle' | 'smart' | 'random';
}
export const DEFAULT_PREFS: Prefs = { voice: 'heart', rate: 1, gap: 1, narration: 100, ambient: 45, music: 25, ambience: 'cosmic',
  musicOn: false, fade: true, duration: 0, haptics: true, theme: 'cosmic', reducedMotion: false, captions: true, keepAwake: true, reminder: '', name: '', lang: 'en', shuffle: 'cycle' };

export interface Entry { id: string; created: number; updated: number; title: string; answers: Record<string, string>; text: string;
  mood: string; tags: string[]; sessionId?: string; selfId?: string; practiceId?: string; kind: 'reflection' | 'belief' | 'worksheet'; voice?: string }
export interface Journey { id: string; created: number; name: string; practiceId: string; variant: string; identity: string; art: string;
  voice: string; ambience: string; minutes: number; stages: string[]; intention: string }
export interface Self { id: string; created: number; updated: number; name: string; description: string; art: string; characteristics: string;
  emotions: string; environment: string; habits: string; perspective: string; lessons: string; archived: boolean }
export interface Session { id: string; at: number; practiceId: string; title: string; seconds: number; completed: boolean; selfId?: string; programDay?: number }
type Tables = { journal: Entry; journeys: Journey; selves: Self; history: Session };
export const TABLES: (keyof Tables)[] = ['journal', 'journeys', 'selves', 'history'];

/* ---- preferences: localStorage ---- */
let prefs: Prefs = DEFAULT_PREFS;
try { prefs = { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem('is.prefs') || '{}') }; } catch { /* private mode */ }
const subs = new Set<() => void>();
const emit = () => subs.forEach(f => f());
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const getPrefs = () => prefs;
export function setPrefs(p: Partial<Prefs>) { prefs = { ...prefs, ...p }; save('is.prefs', prefs); emit(); }
export const usePrefs = () => useSyncExternalStore(subscribe, getPrefs);
export function save(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* full or blocked */ } }
export function load<T>(k: string, fallback: T): T { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; } catch { return fallback; } }

/* ---- structured data: IndexedDB (memory fallback if unavailable) ---- */
const memory: Record<string, Map<string, unknown>> = Object.fromEntries(TABLES.map(t => [t, new Map()]));
const dbp: Promise<IDBDatabase | null> = new Promise(res => {
  try {
    const r = indexedDB.open('infinite-self', 1);
    r.onupgradeneeded = () => TABLES.forEach(t => r.result.createObjectStore(t, { keyPath: 'id' }));
    r.onsuccess = () => res(r.result);
    r.onerror = () => res(null);
  } catch { res(null); }
});
async function run<R>(t: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<R>): Promise<R | null> {
  const db = await dbp; if (!db) return null;
  return new Promise((res, rej) => { const tx = db.transaction(t, mode); const r = fn(tx.objectStore(t)); tx.oncomplete = () => res(r.result); tx.onerror = () => rej(tx.error); });
}
let version = 0;
const bump = () => { version++; emit(); };
export async function all<K extends keyof Tables>(t: K): Promise<Tables[K][]> {
  return ((await run(t, 'readonly', s => s.getAll())) ?? [...memory[t].values()]) as Tables[K][];
}
export async function put<K extends keyof Tables>(t: K, v: Tables[K]) { memory[t].set(v.id, v); await run(t, 'readwrite', s => s.put(v)); bump(); }
export async function remove(t: keyof Tables, id: string) { memory[t].delete(id); await run(t, 'readwrite', s => s.delete(id)); bump(); }
export function useTable<K extends keyof Tables>(t: K): Tables[K][] | null {
  const v = useSyncExternalStore(subscribe, () => version);
  const [rows, setRows] = useState<Tables[K][] | null>(null);
  useEffect(() => { let live = true; all(t).then(r => { if (live) setRows(r.sort((a: any, b: any) => (b.updated ?? b.created ?? b.at) - (a.updated ?? a.created ?? a.at))); }); return () => { live = false; }; }, [t, v]);
  return rows;
}
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/* ---- backup ---- */
export async function exportData() {
  const out: Record<string, unknown> = { app: 'infinite-self', version: 1, exported: new Date().toISOString(), prefs, program: load('is.program', {}), shuffle: load('is.shuffle', null), questions: load('is.questions', []) };
  for (const t of TABLES) out[t] = await all(t);
  return JSON.stringify(out, null, 2);
}
export async function importData(json: string) {
  const d = JSON.parse(json);
  if (d?.app !== 'infinite-self') throw new Error('This is not an Infinite Self backup file.');
  for (const t of TABLES) for (const row of Array.isArray(d[t]) ? d[t] : []) if (row && typeof row.id === 'string') await put(t, row);
  if (d.prefs) setPrefs(d.prefs);
  if (d.program) save('is.program', d.program);
  if (d.shuffle) save('is.shuffle', d.shuffle);
  if (Array.isArray(d.questions)) save('is.questions', [...new Set([...load<string[]>('is.questions', []), ...d.questions])]);
}
export async function clearAll() {
  for (const t of TABLES) { memory[t].clear(); await run(t, 'readwrite', s => s.clear()); }
  Object.keys(localStorage).filter(k => k.startsWith('is.')).forEach(k => localStorage.removeItem(k));
  prefs = DEFAULT_PREFS; bump();
}
export function download(name: string, text: string, type = 'application/json') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
