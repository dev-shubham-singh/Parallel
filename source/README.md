# Infinite Self — Guided Meditation & Identity Exploration

A local-first, installable web app (PWA) designed for iPhone 16 Safari. No server, account or subscription.

## Run and build (inside `source/`)
```
npm install
npm run dev       # local development
npm run build     # output in dist/
npm run preview   # serve the build, then: python tools/e2e.py
```

## GitHub Pages
The repository root holds the built app; the code is in `source/`.
Settings → Pages → Deploy from a branch → `main` / `(root)`.
After changing anything in `source/`, run `sh source/publish.sh`, then commit and push.
Do not edit the files in the root by hand.

On the iPhone, open the page in Safari → Share → **Add to Home Screen**.

## Narration
Recorded ahead of time with the Kokoro-82M neural voice (Apache 2.0) into `public/audio/<voice>/`.
To change the words, edit `tools/content.py`, then run:
```
python tools/content.py
python tools/voice.py kokoro-v1.0.onnx voices-v1.0.bin   # needs ffmpeg, kokoro-onnx, numpy
```
Model files: https://github.com/thewh1teagle/kokoro-onnx/releases
To use a human narrator instead, replace a clip with a 24 kHz mono 48 kbps MP3 of the same name
(`-reservoir 0 -write_xing 0 -id3v2_version 0`) and update its frame count (bytes / 144) in `src/content/voices.json`.

## How audio works
The whole session's narration is stitched into one MP3 in the browser, and the ambience into one track,
so playback can carry on with the phone locked. Volumes and fades are written into the audio because
iOS does not let web pages set media volume.

## Layout
`src/pages` screens · `src/components` shared UI · `src/content` scripts and 30-day path · `src/audio` engine ·
`src/data` storage and backup · `src/utils` progress · `src/hooks` routing · `tools` content, voice, art, tests.

## Known limits
- Lock-screen playback and playing narration with ambience together need confirming on a real iPhone.
- iPhone Safari has no vibration API, and there are no push reminders without a server (a calendar file is offered instead).

## Deep Inner Dialogue (15 meditations + Talk to Your Inner Self)

- Scripts: `tools/deep/a.py`, `b.py`, `c.py`. English and Hinglish are written separately (Hinglish in Devanagari with English words in Latin; `tools/deep/roman.py` makes the Roman captions).
- Narration is pre-recorded with the open Kokoro-82M neural model (Apache 2.0): `af_heart` for English, `hf_alpha` (Hindi female) for Hinglish. Files are in `public/audio/d-en` and `d-hi`. **No speech service, account or API key is used**, either when building or in the app.
- After editing a script: `pip install kokoro-onnx`, download `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the kokoro-onnx GitHub release `model-files-v1.0`, then `python tools/deep/build.py <model> <voices>`. It records only changed lines.
- Each meditation can run 10 to 40 minutes. Speech is never sped up: rests shrink or grow and optional lines are dropped.
- Shuffle logic: `src/utils/shuffle.ts`, tested by `node tools/test_shuffle.mjs`.
- Voice notes and journal entries stay in this browser. The optional speech-to-text button uses the browser's own recogniser, which may send audio to the browser maker.
- Limits: ambient sound is generated in the browser (no recorded nature audio); a typed custom question is shown but not spoken.
