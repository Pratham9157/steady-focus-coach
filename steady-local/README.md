# Steady, the local edition

A calm focus coach that runs entirely on your PC. The camera, microphone, voice typing, AI coach and your data never leave your computer.

## Start it

Double-click **Steady** on your desktop or in the Start menu. No shortcut yet? Open `Steady.bat` in the main folder. The first time it fetches the window and the AI models (about 300 MB, once) and makes the shortcuts.

Steady is a program of its own. Closing the window stops everything, and opening it a second time brings the open one to the front. If the camera stays dark, allow desktop apps to use it in Windows: Settings, Privacy & security, Camera.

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
| Camera reminders: face, gaze, eyes, phone | MediaPipe face landmarker and object detector, in the window | No, nothing is recorded |
| Voice typing | Whisper base.en, in the window | No, audio stays in memory |
| Coach, weekly review, break ideas | Ollama on 127.0.0.1, or the built-in offline coach | No |
| Read aloud | Windows' own installed voices (online voices are skipped) | No |
| Your data | `data/steady.json`, with a backup for each of the last 14 days in `data/backups/` | No |

How this is enforced:

- The server listens on 127.0.0.1 only, and refuses requests that aren't addressed to it.
- The window itself stops every request that doesn't go to that server, and only Steady's own page may use the camera and the microphone.
- Every page is served with a Content-Security-Policy that blocks connections to any other host.
- `app/guard.js` also drops any outside request before it starts. MediaPipe tries to send usage statistics to Google; this stops it.

Break ideas and puzzles open websites in your normal browser only when you click one.

## Finding your way

The bar at the bottom holds every menu. **Focus, Coach, Break** and **Progress** change the page. **Tasks, Habits, Thoughts, Sounds** and **Camera** open a panel each, and Break and Progress have a few more buttons of their own. Every panel has its fixed place at the left or the right, so you can open as many as you like at the same time. The same button or the cross closes a panel, and Esc closes the one you opened last. All are closed when Steady starts and when a session begins; each page keeps the ones you opened on it.

- **Tasks**: click a task to work on it. It then stands above the timer, where you can also tick it off.
- **Habits**: also has "I'm up", "Going to sleep" and "Close the day".
- **Thoughts**: park a thought when something distracts you. It floats on the lake as a lantern. Click it on your break to let it go.
- **Sounds**: rain, thunder, a stream, waves, wind, birds, crickets, fire, piano, guitar, singing bowls and soft noise. Mix them as you like. Below are the volume of the victory music and three sets of colours.
- **Camera**: reminds you during a session when you pick up your phone, get sleepy, look away for long or leave. While the camera is on, the panel shrinks to a small picture, and its button is green.

## The lake, and what happens when you finish

- **The tree** grows with your focus minutes and is full when you reach your daily goal. Each finished task or habit opens a flower.
- **During a session** a quote stands on one side of the tree and some praise for what you did on the other. New ones come every 30 minutes, and no quote comes twice before you had them all. They are in `app/words.js`. Very low windows have no room for them, and narrow ones only for the quote.
- **On Progress** a lantern hangs over each day on which you reached your goal.
- **A finished session** plays victory music with a show on the lake: Full bloom, Fireworks, Star rain or Lantern night. Each one comes once before any comes again. Only a session you complete starts one.
- The victory music is made on your PC by the app itself. So are rain, waves, wind, crickets, bowls and soft noise. Thunder, stream, birds and fire are recordings. Piano and guitar are recorded single notes; what they play is made up as it goes along and never repeats.
- **The lanterns**: a round one that glows orange is a thought you parked. The square paper ones are only there to look at.
- If Steady is behind another window, the music still plays on time and the show waits until you look.
- With "reduce motion" switched on in Windows, nothing moves and there are no shows, only the music and your result.

## Getting started and taking breaks

- **Just 2 minutes**: a tiny session for when you can't start. If you're still going when it ends, it carries on into a full session of the length you picked. Press Finish any time; it all counts.
- **Warm up**: follow a dot for 30 seconds, tap gold circles for 30 more, then your session starts by itself.
- **Puzzles**: each break suggests one from your list as a card under Break, then Puzzle, never the same one twice in a day (a day runs 4am to 4am). Swipe the card or press Another for the next one. With **Add or edit puzzles** you can add your own, untick one to pause it, or remove it.
- **Quick games**: memory match, reaction test, number hunt, light echo, sliding tiles, lanterns out, 2048 and mini sudoku. All run without internet, keep your best result, and can be played with the keyboard. They only open on a break, and close when it ends.

## Files

- `main.mjs`: Steady's window. It runs `server.mjs`, the local server, inside the same program. `preload.cjs` lets a notification bring the window to the front
- `start.bat` and `scripts/setup.ps1`: fetch what is missing, then start Steady
- `app/`: the app (`app.js`, `scene.js` for the lake and the shows, `cheer.js` for the victory music, `sounds.js` for the sounds with the recordings in `sounds/`, `words.js` for the quotes and the praise, `tick.js`, `games.js` and `boards.js` for the games, `vision.js`, `voice.js`, `whisper-worker.js`, `guard.js`, `style.css`). `puzzles.js` is the starter puzzle list; your own edits are saved in `data/`
- `THIRD-PARTY.md`: licences of the design parts, the typefaces and the recordings that come from others
- `runtime/`, `node_modules/` and `models/`: the window (Electron), the libraries and the on-device AI models, fetched at the first start
- `profile/`: what the window remembers, such as its size
- `data/`: your data and daily backups. Back this folder up if you like.

## Troubleshooting

- **The shortcut doesn't work after you moved or renamed the folder**: open `Steady.bat` once. That repairs it.
- **You deleted the shortcuts and want them back**: run `runtime\Steady.exe --shortcuts` here.
- **Start Steady with Windows**: press Win+R, open `shell:startup`, and copy the Steady shortcut into that folder.
- **The first start stopped halfway**: open `Steady.bat` again. It goes on where it stopped.
- **Something is not set up**: Settings lists what is missing and how to add it. When nothing is missing, there is no list.
- **The lake is a plain dark background**: the window can't use 3D graphics (WebGL). Everything else works. Updating the graphics driver usually helps.
- **No victory music**: check its volume in Sounds. Sound also stays off until you have clicked once in the window.
- **Getting a newer version**: with git, `git pull`. With a ZIP, close Steady, extract the new ZIP and copy your `steady-local/data` folder into it. Then open `Steady.bat`.
- **Moving to another PC**: copy this whole folder and open `Steady.bat` there, or use Settings → Copy backup and Restore.
