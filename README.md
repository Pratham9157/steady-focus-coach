# Steady

A calm, private focus coach for people who keep losing their days: late mornings, late nights, and hours that slip away.

Steady keeps you in a gentle routine: wake-up and bedtime check-ins, a focus timer, tasks and habits, a "close the day" ritual that plans tomorrow, and a real celebration when a session is done. The whole window is a lake at dusk: a tree of light grows as you focus, a flower opens for each finished task, and a thought that distracts you becomes a lantern on the water until you let it go. A finished session sets off one of four shows on the lake, each with its own victory music. During a session a quote and some praise stand in the sky, and new ones come every 30 minutes. Every menu is there by name and opens in a place of its own beside the lake, several at a time if you like; at the start all are closed. On breaks there is a breathing lotus in a cove of water lilies, videos and podcasts, stretches, riddles and tiny challenges. The local version also has a daily puzzle rotation you can edit, two quick break games, and gentle ways to start when you can't.

There are two versions here:

| | `steady-local/` (recommended) | `index.html` |
|---|---|---|
| Runs | On your Windows PC, in an Edge app window | As a Claude artifact page |
| Camera and focus watch | MediaPipe face, gaze, sleepy-eyes and phone detection, on your PC | Simple face detection in the browser |
| Voice typing | Whisper, on your PC | Claude dictation (cloud) |
| AI coach | Llama 3.2 through Ollama, on your PC, or a built-in offline coach | Claude |
| Data | A JSON file on your PC, with daily backups | Your Claude account or the browser |

## Run the local version

Needs Windows, Node.js 20+ and Microsoft Edge (or Chrome).

```bat
cd steady-local
setup.bat
start.bat
```

`setup.bat` installs the libraries, downloads the on-device models (about 85 MB) and creates a desktop shortcut. For the full AI coach, install [Ollama](https://ollama.com) and run `ollama pull llama3.2:3b`. See [steady-local/README.md](steady-local/README.md) for how the privacy guarantees are enforced.
