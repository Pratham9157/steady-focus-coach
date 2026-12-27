# Steady, the local edition

A calm focus coach that runs entirely on your PC. The camera, microphone, voice typing, AI coach and your data never leave your computer.

## Start it

Double-click **Steady** on your desktop, or `start.bat` in this folder. A small black window starts the local server (it can stay minimised), and Steady opens in its own Edge window. Close the black window to stop Steady.

The first time you turn on the camera or mic, Edge asks for permission. Allow it once and it remembers.

## Turn on the full AI coach (optional, once)

Without this, Steady uses its built-in offline coach, which plans your day, reviews it and helps with sleep from your own numbers.

1. Install **Ollama** from https://ollama.com (free). It runs AI models on your own PC.
2. Open a terminal and run `ollama pull llama3.2:3b` (about 2 GB, once).
3. Steady finds the model by itself. If you install more than one, choose between them in Settings.

Until then, a short hint appears after a session. "Don't show again" switches it off for good.

On a Ryzen 5 5600H with 16 GB of RAM, a 3B model answers in a few seconds. Bigger models such as `qwen2.5:7b` are smarter but slower.

## What runs where

| Feature | What does the work | Leaves your PC? |
|---|---|---|
| Camera reminders: face, gaze, eyes, phone | MediaPipe face landmarker and object detector, in the browser | No, nothing is recorded |
| Voice typing | Whisper base.en, in a browser worker | No, audio stays in memory |
| Coach, weekly review, break ideas | Ollama on 127.0.0.1, or the built-in offline coach | No |
| Read aloud | Windows' own installed voices (online voices are skipped) | No |
| Your data | `data/steady.json`, with a backup for each of the last 14 days in `data/backups/` | No |

How this is enforced:

- The server listens on 127.0.0.1 only, and refuses requests that aren't addressed to it.
- Every page is served with a Content-Security-Policy that blocks connections to any other host.
- `app/guard.js` also drops any outside request before it starts. MediaPipe tries to send usage statistics to Google; this stops it.

Break ideas and puzzles open websites in your normal browser only when you click one.

## Finding your way

The bar at the bottom holds every menu. **Focus, Coach, Break** and **Progress** change the page. **Tasks, Habits, Thoughts, Sounds** and **Camera** open a panel each, and Break and Progress have a few more buttons of their own. Every panel has its fixed place at the left or the right, so you can open as many as you like at the same time. The same button or the cross closes a panel, and Esc closes the one you opened last. All are closed when Steady starts and when a session begins; each page keeps the ones you opened on it.

- **Tasks**: click a task to work on it. It then stands above the timer, where you can also tick it off.
- **Habits**: also has "I'm up", "Going to sleep" and "Close the day".
- **Thoughts**: park a thought when something distracts you. It floats on the lake as a lantern. Click it on your break to let it go.
- **Sounds**: rain, waves, soft noise and crickets, the volume of the victory music, and three sets of colours.
- **Camera**: reminds you during a session when you pick up your phone, get sleepy, look away for long or leave. Its button is green while the camera is on.

## The lake, and what happens when you finish

- **The tree** grows with your focus minutes and is full when you reach your daily goal. Each finished task or habit opens a flower.
- **During a session** a quote stands on one side of the tree and some praise for what you did on the other. New ones come every 30 minutes, and no quote comes twice before you had them all. They are in `app/words.js`. Very low windows have no room for them, and narrow ones only for the quote.
- **On Progress** a lantern hangs over each day on which you reached your goal.
- **A finished session** plays victory music with a show on the lake: Full bloom, Fireworks, Star rain or Lantern night. Each one comes once before any comes again. Only a session you complete starts one.
- All the music and sounds are made on your PC by the app itself; there are no recordings.
- If Steady is behind another window, the music still plays on time and the show waits until you look.
- With "reduce motion" switched on in Windows, nothing moves and there are no shows, only the music and your result.

## Getting started and taking breaks

- **Just 2 minutes**: a tiny session for when you can't start. If you're still going when it ends, it carries on into a full session of the length you picked. Press Finish any time; it all counts.
- **Warm up**: follow a dot for 30 seconds, tap gold circles for 30 more, then your session starts by itself.
- **Puzzles**: each break suggests one from your list as a card under Break, then Puzzle, never the same one twice in a day (a day runs 4am to 4am). Swipe the card or press Another for the next one. Under "My puzzles" you can add your own, untick one to pause it, or remove it.
- **Quick games**: memory match and a reaction test. They only open on a break, and close when it ends.

## Files

- `server.mjs`: the local server (no dependencies beyond Node.js)
- `app/`: the app (`app.js`, `scene.js` for the lake and the shows, `cheer.js` for the victory music, `words.js` for the quotes and the praise, `tick.js`, `games.js`, `vision.js`, `voice.js`, `whisper-worker.js`, `guard.js`, `style.css`). `puzzles.js` is the starter puzzle list; your own edits are saved in `data/`
- `THIRD-PARTY.md`: licences of the design parts and the typefaces that come from others
- `models/`: the on-device AI models (downloaded once by `setup.bat`)
- `data/`: your data and daily backups. Back this folder up if you like.
- `scripts/make-shortcuts.ps1`: recreates the desktop shortcut. Run it with `-Startup` to also start Steady when Windows starts.

## Troubleshooting

- **The desktop shortcut flashes and nothing opens**: the shortcut stores this folder's full path, so it breaks if you move or rename the folder. Run `powershell -ExecutionPolicy Bypass -File scripts\make-shortcuts.ps1` here to recreate it.
- **Something is not set up**: Settings lists what is missing and how to add it. When nothing is missing, there is no list.
- **The lake is a plain dark background**: the browser can't use 3D graphics (WebGL). Everything else works. Updating the graphics driver usually helps.
- **No victory music**: check its volume in Sounds. The browser also keeps sound off until you have clicked once in the window.
- **Port in use**: set `STEADY_PORT=5190` before `start.bat`.
- **Moving to another PC**: copy this whole folder, or use Settings → Copy backup and Restore.
