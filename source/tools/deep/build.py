"""Builds src/content/deep.json and records narration. English: Kokoro af_heart. Hinglish: Kokoro hf_alpha (Hindi, female).
Run from source/:  python tools/deep/build.py kokoro-v1.0.onnx voices-v1.0.bin   (resumable; omit models to only rebuild text)"""
import re, sys, json, hashlib, pathlib, subprocess, collections, unicodedata
here = pathlib.Path(__file__).resolve().parent; root = here.parents[1]
sys.path.insert(0, str(here))
from roman import roman
ns = {}
M = []
for f in ('a.py', 'b.py', 'c.py'):
    g = {}; exec((here / f).read_text(), g); M += g['M']; ns.update(g)
g = {}; exec((here / 'd.py').read_text(), g)
for m in M:
    for lang in ('en', 'hi'):
        for i, lines in enumerate(g['E'][m['id']][lang], 1):
            old = m[lang][i].strip().split('\n')
            m[lang][i] = '\n'.join(old[:-1] + lines + old[-1:])
QUESTIONS, CUSTOM_EN, INNER = ns['QUESTIONS'], ns['CUSTOM_EN'], ns['INNER']
PAUSE = [6, 9, 12, 12, 16, 5]; WEIGHT = [.08, .14, .11, .30, .29, .08]

def parse(line, stage):
    line = line.strip(); optional = line.startswith('?'); line = line.lstrip('?')
    m = re.search(r'\s*\|(\d+|H)$', line)
    pause = PAUSE[stage] if not m else (-1 if m[1] == 'H' else int(m[1]))
    return (re.sub(r'\s*\|(\d+|H)$', '', line), pause, optional)

spoken = {'d-en': {}, 'd-hi': {}}
def clip(lang, text):
    spoken[lang][text] = hashlib.sha1(text.encode()).hexdigest()[:12]
    return text
def show(lang, text): return roman(text) if lang == 'd-hi' else text
def enc_line(lang, text, pause, optional):
    clip(lang, text)
    return f"{'?' if optional else ''}{show(lang, text)}|{'H' if pause < 0 else pause}"

def practice(m, lang):
    key = 'en' if lang == 'd-en' else 'hi'
    stages = []
    for i, block in enumerate(m[key]):
        lines = [enc_line(lang, *parse(l, i)) for l in block.strip().split('\n') if l.strip()]
        stages.append(dict(id=f's{i}', name=m['names'][i], short=m['names'][i], weight=WEIGHT[i], instruction=m['blurb'], lines=lines, variant=False))
    p = dict(id=m['id'], category='Deep Inner Dialogue', title=m['title'], art=m['art'], blurb=m['blurb'], ambience=m['ambience'],
             durations=[10, 15, 20, 25, 30, 40], duration=m['duration'], stages=stages)
    if m is INNER:
        stages[2]['variant'] = True
        p['variantLabel'] = 'Your question'
        p['variants'] = [dict(id=v, title=en, lines=[enc_line(lang, (CUSTOM_EN if v == 'custom' else en) if lang == 'd-en' else hi, 10, False)]) for v, en, hi in QUESTIONS]
    elif 'variants' in m:
        stages[3]['variant'] = True
        p['variantLabel'] = m['variantLabel']
        p['variants'] = [dict(id=v, title=t, lines=[enc_line(lang, en if lang == 'd-en' else hi, 14, False)]) for v, t, en, hi in m['variants']]
    return p

out = {lang: [practice(m, lang) for m in M + [INNER]] for lang in spoken}
grounding_hi = ["चलिए, साथ में वापस आते हैं। अगर आँखें बंद हैं, तो खोल लीजिए।", "कमरे में देखिए, और तीन चीज़ों के नाम लीजिए।",
                "पैरों को ज़मीन पर दबाइए, और हाथों को महसूस कीजिए।", "एक आरामदायक साँस लीजिए। आप यहीं हैं, और जितना चाहें वक़्त ले सकते हैं।"]
grounding_en = ["Let's come back together. Open your eyes, if they are closed.", "Look around the room, and name three things you can see.",
                "Press your feet into the floor, and feel your hands.", "Take one comfortable breath. You are here, and you can take all the time you need."]
preview = {'d-en': "Hello. I will be your guide. Take your time, and let your shoulders soften.", 'd-hi': "नमस्ते। मैं आपकी guide हूँ। आराम से बैठिए, और कंधों को ढीला छोड़ दीजिए।"}
extra = {lang: dict(grounding=[clip(lang, t) for t in g], preview=clip(lang, preview[lang])) for lang, g in (('d-en', grounding_en), ('d-hi', grounding_hi))}

def display_key(lang, text): return show(lang, text)
for lang in spoken:
    extra[lang] = {k: ([display_key(lang, x) for x in v] if isinstance(v, list) else display_key(lang, v)) for k, v in extra[lang].items()}

def write_json(counts):
    clips = {lang: {show(lang, t): [h, counts[lang].get(h, 0)] for t, h in d.items()} for lang, d in spoken.items()}
    (root / 'src/content/deep.json').write_text(json.dumps(dict(practices=out, extra=extra, clips=clips), ensure_ascii=False, separators=(',', ':')))

def counts():
    return {lang: {f.stem: f.stat().st_size // 144 for f in (root / 'public/audio' / lang).glob('*.mp3')} for lang in spoken}

if __name__ == '__main__':
    print({k: len(v) for k, v in spoken.items()}, flush=True)
    if len(sys.argv) > 2:
        import numpy as np
        from kokoro_onnx import Kokoro
        k = Kokoro(sys.argv[1], sys.argv[2])
        for lang, voice, code in (('d-en', 'af_heart', 'en-us'), ('d-hi', 'hf_alpha', 'hi')):
            d = root / 'public/audio' / lang; d.mkdir(parents=True, exist_ok=True)
            for i, (text, h) in enumerate(spoken[lang].items()):
                f = d / f'{h}.mp3'
                if f.exists(): continue
                ph = k.tokenizer.phonemize(text, code)
                ph = re.sub(r'\([a-z-]+\)', '', ph)          # espeak language switch tags would be read aloud
                a, sr = k.create(ph, voice=voice, speed=0.82 if lang == 'd-hi' else 0.84, is_phonemes=True)
                a = a * min(0.7 / max(np.abs(a).max(), 1e-6), 3)
                tmp = d / f'{h}.tmp'
                subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '48k',
                                '-reservoir', '0', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', str(tmp)], input=a.astype(np.float32).tobytes(), check=True)
                tmp.rename(f)
                if i % 50 == 0: print(lang, i, flush=True)
        keep = {lang: set(d.values()) for lang, d in spoken.items()}
        for lang in spoken:
            for f in (root / 'public/audio' / lang).glob('*.mp3'):
                if f.stem not in keep[lang]: f.unlink()
    write_json(counts())
    print('DONE', flush=True)
