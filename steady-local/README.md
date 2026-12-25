# Steady, the local edition

A calm focus coach that runs entirely on your PC. The camera, microphone, voice typing, AI coach and your data never leave your computer.

## Start it

Double-click **Steady** on your desktop, or `start.bat` in this folder. A small black window starts the local server (it can stay minimised), and Steady opens in its own Edge window. Close the black window to stop Steady.

The first time you turn on the camera or mic, Edge asks for permission. Allow it once and it remembers.

## Turn on the full AI coach (optional, once)

Without this, Steady uses its built-in offline coach, which plans your day, reviews it and helps with sleep from your own numbers.

1. Install **Ollama** from https://ollama.com (free). It runs AI models on your own PC.
2. Open a terminal and run `ollama pull llama3.2:3b` (about 2 GB, once).
3. Reopen Steady. It finds the model by itself; choose a different one in Settings if you install more.

On a Ryzen 5 5600H with 16 GB of RAM, a 3B model answers in a few seconds. Bigger models such as `qwen2.5:7b` are smarter but slower.

## What runs where

| Feature | What does the work | Leaves your PC? |
|---|---|---|
| Focus watch: face, gaze, eyes, phone | MediaPipe face landmarker and object detector, in the browser | No |
| Sound check | Loudness and voice-band levels, in the browser | No, nothing is recorded |
| Voice typing | Whisper base.en, in a browser worker | No, audio stays in memory |
| Coach, weekly review, break ideas | Ollama on 127.0.0.1, or the built-in offline coach | No |
| Read aloud | Windows' own installed voices (online voices are skipped) | No |
| Your data | `data/steady.json`, with a backup for each of the last 14 days in `data/backups/` | No |

How this is enforced:

- The server listens on 127.0.0.1 only, and refuses requests that aren't addressed to it.
- Every page is served with a Content-Security-Policy that blocks connections to any other host.
- `app/guard.js` also drops any outside request before it starts. MediaPipe tries to send usage statistics to Google; this stops it.

Break ideas and puzzles open websites in your normal browser only when you click one.

## Getting started and taking breaks

- **Just 2 minutes**: a tiny session for when you can't start. If you're still going when it ends, it carries on into a full session of the length you picked. Press Finish any time; it all counts.
- **Warm up first**: follow a dot for 30 seconds, tap gold circles for 30 more, then your session starts by itself.
- **Puzzles**: each break suggests one from "My puzzles" on the Break page, never the same one twice in a day (a day runs 4am to 4am). Add your own, untick one to pause it, or remove it.
- **Quick games**: memory match and a reaction test. They only open on a break, and close when it ends.

## Files

- `server.mjs`: the local server (no dependencies beyond Node.js)
- `app/`: the app (`app.js`, `games.js`, `vision.js`, `voice.js`, `whisper-worker.js`, `guard.js`, `style.css`). `puzzles.js` is the starter puzzle list; your own edits are saved in `data/`
- `models/`: the on-device AI models (downloaded once by `setup.bat`)
- `data/`: your data and daily backups. Back this folder up if you like.
- `scripts/make-shortcuts.ps1`: recreates the desktop shortcut. Run it with `-Startup` to also start Steady when Windows starts.

## Troubleshooting

- **The desktop shortcut flashes and nothing opens**: the shortcut stores this folder's full path, so it breaks if you move or rename the folder. Run `powershell -ExecutionPolicy Bypass -File scripts\make-shortcuts.ps1` here to recreate it.
- **"Vision models could not load"**: run `setup.bat` once more.
- **The coach says Ollama isn't running**: start Ollama from the Start menu (it usually runs in the tray).
- **Port in use**: set `STEADY_PORT=5190` before `start.bat`.
- **Moving to another PC**: copy this whole folder, or use Settings → Copy backup and Restore.
