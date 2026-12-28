# Steady, the local edition

A calm focus coach that runs entirely on your PC. The camera, microphone, voice typing, AI coach, its voice and your data never leave your computer. Only the videos for your break come from the internet.

## Start it

Double-click **Steady** on your desktop or in the Start menu. No shortcut yet? Open `Steady.bat` in the main folder. The first time it fetches the window and the AI models (about 740 MB, once) and makes the shortcuts.

Steady is a program of its own. Closing the window stops everything, and opening it a second time brings the open one to the front. If the camera stays dark, allow desktop apps to use it in Windows: Settings, Privacy & security, Camera.

## Turn on the full AI coach (optional, once)

Without this, Steady uses its built-in offline coach, which plans your day, reviews it and helps with sleep from your own numbers.

1. Install **Ollama** from https://ollama.com (free). It runs AI models on your own PC.
2. Open a terminal and run `ollama pull llama3.2:3b` (about 2 GB, once).
3. Steady finds the model by itself. If you install more than one, choose between them in Settings.

Until then, a short hint appears after a session. "Don't show again" switches it off for good.

On a Ryzen 5 5600H with 16 GB of RAM, a 3B model starts to answer after about a second: it gets ready while the Coach page opens. Bigger models such as `qwen2.5:7b` are smarter but slower.

## What runs where

| Feature | What does the work | Leaves your PC? |
|---|---|---|
| Camera reminders: face, gaze, eyes, phone | MediaPipe face landmarker and object detector, in the window | No, nothing is recorded |
| Voice typing | Whisper base.en, in the window | No, audio stays in memory |
| Coach, weekly review | Ollama on 127.0.0.1, or the built-in offline coach | No |
| The coach's voice | Kokoro, in a small helper program that runs only while it is needed | No |
| Videos on your break | YouTube's own player, in a frame without cookies | Yes: YouTube sees which video plays, and your internet address. Nothing of yours is sent |
| New videos | The local server reads the public lists of 41 YouTube channels, at most every six hours and only when you open Break | Yes: YouTube sees your internet address. Nothing of yours is sent |
| Searching all of YouTube | YouTube Data API, with your own key. Without a key, only Steady's own list is searched, on your PC | Yes: Google gets your search words and your key |
| Your data | `data/steady.json`, with a backup for each of the last 14 days in `data/backups/` | No |
| Your YouTube key | `data/youtube-key.txt`. It is not in the backups, and the page never gets to see it | Only to Google, when you search |

How this is enforced:

- The server listens on 127.0.0.1 only, and refuses requests that aren't addressed to it.
- The window itself stops every request that doesn't go to that server, and only Steady's own page may use the camera and the microphone. The one exception is the frame in which a video plays: it can load YouTube's files and fill the screen, and nothing else.
- Every page is served with a Content-Security-Policy that blocks connections to any other host, except that frame.
- `app/guard.js` also drops any outside request before it starts. MediaPipe tries to send usage statistics to Google; this stops it.

Only the local server itself asks YouTube for new videos and search results, and it asks for nothing else. The pictures in the video list are fetched when you open it. Puzzles open their website in your normal browser, only when you click one.

## Finding your way

The bar at the bottom holds every menu. **Focus, Coach, Break** and **Progress** change the page. **Tasks, Habits, Thoughts, Sounds** and **Camera** open a panel each, and Break and Progress have a few more buttons of their own. Every panel has its fixed place at the left or the right, so you can open as many as you like at the same time. The same button or the cross closes a panel, and Esc closes the one you opened last. All are closed when Steady starts and when a session begins; each page keeps the ones you opened on it.

- **Tasks**: click a task to work on it. It then stands above the timer, where you can also tick it off.
- **Habits**: also has "I'm up", "Going to sleep" and "Close the day".
- **Thoughts**: park a thought when something distracts you. It floats on the lake as a lantern. Click it when you're done with it.
- **Sounds**: rain, thunder, a stream, waves, wind, birds, crickets, fire, piano, guitar, singing bowls and soft noise. Mix them as you like. Below are the volume of the victory music and three sets of colours.
- **Camera**: reminds you during a session when you pick up your phone, get sleepy, look away for long or leave. While the camera is on, the panel shrinks to a small picture, and its button is green.

## The lake, and what happens when you finish

- **The tree** grows with your focus minutes and is full when you reach your daily goal. It also notices each finished task and habit.
- **During a session** a quote stands on one side of the tree and some praise for what you did on the other. New ones come every 30 minutes, and no quote comes twice before you had them all. They are in `app/words.js`. Very low windows have no room for them, and narrow ones only for the quote.
- **A finished session** plays victory music with a show on the lake. There are several, and each one comes once before any comes again. Only a session you complete starts one.
- The victory music is made on your PC by the app itself. So are rain, crickets, bowls and soft noise. Everything else is a real recording: thunder, a stream, sea waves, wind in the leaves, birds on a park morning and a fire. Piano and guitar play recorded pieces by Satie, Bach, Debussy, Chopin, Beethoven and Tárrega, one after the other.
- **The lanterns**: a balloon-shaped one that glows orange is a thought you parked. The small paper ones on wooden floats are only there to look at.
- If Steady is behind another window, the music still plays on time and the show waits until you look.
- With "reduce motion" switched on in Windows, nothing moves and there are no shows, only the music and your result.

## Getting started and taking breaks

- **Just 2 minutes**: a tiny session for when you can't start. If you're still going when it ends, it carries on into a full session of the length you picked. Press Finish any time; it all counts.
- **Warm up**: follow a dot for 30 seconds, tap gold circles for 30 more, then your session starts by itself.
- **Puzzles**: each break suggests one from your list as a card under Break, then Puzzle, never the same one twice in a day (a day runs 4am to 4am). Swipe the card or press Another for the next one. With **Add or edit puzzles** you can add your own, untick one to pause it, or remove it.
- **Videos**: Break, then Videos, offers four that fit the length of your break, half of them close to your break interests in Settings. Two of the four are new: uploads of the last 60 days from 41 channels chosen by hand, with their age on the picture. **Show others** brings four more, and those you haven't had always come first. The video plays large, right on the Break page, and the break lasts as long as it does. When it ends, nothing else starts: one click begins your next session. The lasting part of the list has 203 videos chosen by hand, without news or drama. 23 of them are calm music. They come only when you pick the topic **Music** or search for them, because one song easily turns into five. The list and the channels are in `app/videos.js`, where you can add your own.
- **Searching for a video**: the box above the videos looks through Steady's own and new ones at once. With a free key from Google it searches all of YouTube, 100 times a day: press **Add YouTube API key** below the box, or in Settings, and follow the three steps there. Results play in the same place as the others. That goes for songs too, except those whose owners don't allow them outside YouTube: these don't show up. The search is closed during a focus session.
- **Quick games**: memory match, reaction test, number hunt, light echo, sliding tiles, lanterns out, 2048 and mini sudoku. All run without internet, keep your best result, and can be played with the keyboard. They have soft sounds, all in one scale so that they fit the music of the lake; **Sound on** below the game switches them off. They only open on a break, and close when it ends.

## Files

- `main.mjs`: Steady's window. It runs `server.mjs`, the local server, inside the same program. `preload.cjs` lets a notification bring the window to the front
- `tube.mjs`: new videos and the YouTube search
- `speech.mjs`: the coach's voice. The server starts it when it is needed and ends it after five quiet minutes
- `start.bat` and `scripts/setup.ps1`: fetch what is missing, then start Steady
- `app/`: the app (`app.js`, `scene.js` for the lake and the shows, `cheer.js` for the victory music, `sounds.js` for the sounds with the recordings in `sounds/`, `words.js` for the quotes and the praise, `answer.js` for the coach's answers and how they are read aloud, `watch.js` for the videos, `tick.js`, `games.js` and `boards.js` for the games, `taps.js` for their sounds with the recordings in `sounds/play/`, `vision.js`, `voice.js`, `whisper-worker.js`, `guard.js`, `style.css`). `puzzles.js` is the starter puzzle list; your own edits are saved in `data/`. `videos.js` is the list of videos and channels
- `THIRD-PARTY.md`: licences of the design parts, the typefaces and the recordings that come from others
- `runtime/`, `node_modules/` and `models/`: the window (Electron), the libraries and the on-device AI models, fetched at the first start
- `profile/`: what the window remembers, such as its size
- `data/`: your data and daily backups, and your YouTube key if you added one. Back this folder up if you like, but don't share it.

## Troubleshooting

- **The shortcut doesn't work after you moved or renamed the folder**: open `Steady.bat` once. That repairs it.
- **You deleted the shortcuts and want them back**: run `runtime\Steady.exe --shortcuts` here.
- **Start Steady with Windows**: press Win+R, open `shell:startup`, and copy the Steady shortcut into that folder.
- **The first start stopped halfway**: open `Steady.bat` again. It goes on where it stopped.
- **Something is not set up**: Settings lists what is missing and how to add it. When nothing is missing, there is no list.
- **The lake is a plain dark background**: the window can't use 3D graphics (WebGL). Everything else works. Updating the graphics driver usually helps.
- **No victory music**: check its volume in Sounds. Sound also stays off until you have clicked once in the window.
- **The coach has no voice**: the button with the loudspeaker is in the text box of the Coach page. If it is missing, close Steady and open `Steady.bat` once, which fetches the voice. Four voices are in Settings; choosing one lets you hear it.
- **A video doesn't play**: videos need the internet. If only one refuses, choose Show others; it won't be offered again.
- **Searching all of YouTube doesn't work**: Steady says why under the search box. Google may need a few minutes after you switched on YouTube Data API v3. After 100 searches, the next day brings new ones. Until then Steady searches its own list.
- **The games are silent**: press **Sound off** below the game to switch it to Sound on. The gold circles of the reaction test are silent on purpose, so that your results stay comparable.
- **Getting a newer version**: with git, `git pull`. With a ZIP, close Steady, extract the new ZIP and copy your `steady-local/data` folder into it. Then open `Steady.bat`.
- **Moving to another PC**: copy this whole folder and open `Steady.bat` there, or use Settings → Copy backup and Restore.
