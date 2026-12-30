"""Checks every recorded file, then speech-recognises a sample. python tools/deep/check_audio.py <whisper-small dir> [sample per language]"""
import sys, json, re, pathlib, subprocess, difflib, random, unicodedata
import numpy as np
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import build
root = build.root; bad = []
def pcm(f):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)
for lang, texts in build.spoken.items():
    rates = []
    for text, h in texts.items():
        f = root / 'public/audio' / lang / f'{h}.mp3'
        if not f.exists(): bad.append((lang, 'missing', text)); continue
        a = pcm(f); d = len(a) / 16000
        if f.stat().st_size % 144: bad.append((lang, 'frames', text))
        if np.abs(a).max() < 0.1: bad.append((lang, 'silent', text))
        rates.append((len(text) / d, text, d))
    med = float(np.median([r[0] for r in rates]))
    bad += [(lang, f'odd length {d:.1f}s', t) for r, t, d in rates if len(t) > 30 and not 0.6 * med < r < 1.6 * med]
    print(lang, len(texts), 'files; total speech minutes', round(sum(r[2] for r in rates) / 60, 1))
print('problems:', len(bad)); [print(' ', *b) for b in bad[:20]]
if len(sys.argv) > 1:
    import sherpa_onnx
    M = sys.argv[1] + '/small-'; n = int(sys.argv[2]) if len(sys.argv) > 2 else 30
    norm = lambda s: ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if unicodedata.category(c)[0] in 'LM' and c not in '़ँं')
    for lang, code in (('d-en', 'en'), ('d-hi', 'hi')):
        rec = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=M + 'encoder.int8.onnx', decoder=M + 'decoder.int8.onnx', tokens=M + 'tokens.txt', language=code, num_threads=2)
        scores = []
        for text in random.Random(1).sample([t for t in build.spoken[lang] if 25 < len(t) < 200], n):
            s = rec.create_stream(); s.set_option('max_tokens_per_second', '40')
            s.accept_waveform(16000, pcm(root / 'public/audio' / lang / f'{build.spoken[lang][text]}.mp3')); rec.decode_stream(s)
            scores.append((difflib.SequenceMatcher(None, norm(text), norm(s.result.text)).ratio(), text, s.result.text))
        scores.sort()
        print(lang, 'sample', n, 'median match', round(scores[n // 2][0], 2), '; weakest:')
        for x in scores[:5]: print(f'  {x[0]:.2f}\n    wrote: {x[1]}\n    heard: {x[2]}')
