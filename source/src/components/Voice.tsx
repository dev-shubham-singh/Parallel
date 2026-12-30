import { useRef, useState } from 'react';
import { Mic, Square, Trash2, AudioLines } from 'lucide-react';

/** A voice note kept on this device with the journal entry (only if the entry is saved). */
export function VoiceNote({ value, onChange }: { value?: string; onChange: (v?: string) => void }) {
  const rec = useRef<MediaRecorder | null>(null);
  const [on, setOn] = useState(false), [error, setError] = useState('');
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return <p className="muted">Voice notes are not supported in this browser.</p>;
  const session = (type: string) => { try { (navigator as any).audioSession.type = type; } catch { /* Safari only */ } };
  const start = async () => {
    setError('');
    try {
      session('play-and-record');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream), chunks: Blob[] = [];
      r.ondataavailable = e => chunks.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach(t => t.stop()); session('playback'); setOn(false); clearTimeout(limit);
        const fr = new FileReader(); fr.onload = () => onChange(fr.result as string); fr.readAsDataURL(new Blob(chunks, { type: r.mimeType }));
      };
      const limit = setTimeout(() => r.state === 'recording' && r.stop(), 180000);
      rec.current = r; r.start(); setOn(true);
    } catch { setError('The microphone is not available. Check the permission for this site.'); }
  };
  return <>
    {value && <><audio controls src={value} style={{ width: '100%' }} /><button className="link" onClick={() => onChange(undefined)}><Trash2 size={14} /> Remove voice note</button></>}
    <button className="btn" onClick={() => on ? rec.current?.stop() : start()}>{on ? <><Square size={16} />Stop recording</> : <><Mic size={16} />{value ? 'Record again' : 'Record a voice note'}</>}</button>
    {error && <p className="note">{error}</p>}
  </>;
}

/** Optional speech to text, only where the browser offers it. */
export function Dictate({ lang, onText }: { lang: string; onText: (t: string) => void }) {
  const Ctor = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
  const rec = useRef<any>(null);
  const [on, setOn] = useState(false);
  if (!Ctor) return <p className="muted">Speech to text is not available here. You can type, or use the microphone on your keyboard.</p>;
  const toggle = () => {
    if (on) return rec.current?.stop();
    const r = new Ctor(); r.lang = lang; r.continuous = true; r.interimResults = false;
    r.onresult = (e: any) => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) onText(e.results[i][0].transcript.trim()); };
    r.onend = () => setOn(false); r.onerror = () => setOn(false);
    rec.current = r; r.start(); setOn(true);
  };
  return <><button className="btn" onClick={toggle}>{on ? <><Square size={16} />Stop listening</> : <><AudioLines size={16} />Speak your reflection</>}</button>
    <p className="muted">Speech to text is done by your browser, which may send the audio to its provider (Apple in Safari).</p></>;
}
