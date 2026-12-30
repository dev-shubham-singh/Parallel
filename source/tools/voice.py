"""Pre-renders narration with Kokoro-82M (Apache-2.0 neural TTS) into frame-exact MP3 clips.
Run: python tools/voice.py /path/kokoro-v1.0.onnx /path/voices-v1.0.bin   (resumable)"""
import json, sys, subprocess, hashlib, pathlib, numpy as np
from kokoro_onnx import Kokoro
data = json.load(open("src/content/practices.json"))
lines = []
for p in data["practices"]:
    for s in p["stages"]: lines += s["lines"]
    for v in p.get("variants", []): lines += v["lines"]
lines += data["checkins"] + data["grounding"] + [data["preview"]]
lines = list(dict.fromkeys(l.lstrip("?") for l in lines))
def key(t): return hashlib.sha1(t.encode()).hexdigest()[:12]
VOICES = [("heart","af_heart","en-us"),("emma","bf_emma","en-gb"),("michael","am_michael","en-us")]
def enc(pcm, sr, path):
    subprocess.run(["ffmpeg","-v","error","-y","-f","f32le","-ar",str(sr),"-ac","1","-i","-","-ar","24000",
      "-c:a","libmp3lame","-b:a","48k","-reservoir","0","-write_xing","0","-id3v2_version","0",str(path)],
      input=pcm.astype(np.float32).tobytes(), check=True)
pathlib.Path("public/audio").mkdir(parents=True, exist_ok=True)
enc(np.zeros(24000), 24000, "public/audio/silence.mp3")
k = Kokoro(sys.argv[1], sys.argv[2])
manifest = {}
for vid, name, lang in VOICES:
    d = pathlib.Path("public/audio")/vid; d.mkdir(exist_ok=True)
    manifest[vid] = {}
    for i, text in enumerate(lines):
        f = d/f"{key(text)}.mp3"
        if not f.exists():
            a, sr = k.create(text, voice=name, speed=0.86, lang=lang)
            a = a * min(0.7/max(np.abs(a).max(),1e-6), 3)
            enc(a, sr, f)
        manifest[vid][text] = [key(text), f.stat().st_size//144]   # [id, frame count]
        if i % 25 == 0: print(vid, i, len(lines), flush=True)
    json.dump(manifest, open("src/content/voices.json","w"), separators=(",",":"))
print("DONE", len(lines))
