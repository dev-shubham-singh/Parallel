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
