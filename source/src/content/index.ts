import data from './practices.json';
import voiceData from './voices.json';
import { DEEP_CLIPS, deepPractice } from './deep';

export interface Stage { id: string; name: string; short: string; weight: number; instruction: string; lines: string[]; variant: boolean }
export interface Variant { id: string; title: string; lines: string[] }
export interface Practice {
  id: string; category: string; title: string; art: string; featured?: boolean; blurb: string; durations: number[]; duration: number;
  variantLabel?: string; custom?: boolean; variants?: Variant[]; stages: Stage[];
}
export const PRACTICES = data.practices as Practice[];
export const CHECKINS: string[] = data.checkins;
export const GROUNDING: string[] = data.grounding;
export const PREVIEW: string = data.preview;
export const practice = (id: string, voice?: string): Practice => deepPractice(id, voice) ?? PRACTICES.find(p => p.id === id) ?? PRACTICES[0];
export const VOICE_CLIPS = { ...voiceData, ...DEEP_CLIPS } as unknown as Record<string, Record<string, [string, number]>>;
export const VOICES = [
  { id: 'heart', label: 'Warm Female', note: 'Warm, soft (American)' },
  { id: 'emma', label: 'Gentle Female', note: 'Calm, clear (British)' },
  { id: 'michael', label: 'Calm Male', note: 'Low, steady (American)' },
].filter(v => VOICE_CLIPS[v.id]);
export const art = (name: string) => `./art/${name}.webp`;
export const ART = ['hero','portal','zero','parallel','viewpoint','future','cosmos','mountain','beach','forest','city','home','movies','journal','emotion','attention','belief','domains'];
export const AMBIENCES = [
  ['silence','Silence'], ['rain','Gentle rain'], ['ocean','Ocean waves'], ['forest','Forest'], ['wind','Wind'],
  ['cosmic','Cosmic calm'], ['drone','Gentle drones'], ['bowls','Singing bowls'],
] as const;
