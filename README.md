# Steady

A calm, private focus coach for people who keep losing their days: late mornings, late nights, and hours that slip away.

Steady keeps you in a gentle routine: wake-up and bedtime check-ins, a focus timer, tasks and habits, a "close the day" ritual that plans tomorrow, and a real celebration when a session is done. The whole window is a lake at dusk: a tree of light grows as you focus, a flower opens for each finished task, and a thought that distracts you becomes a lantern on the water until you let it go. A finished session sets off one of four shows on the lake, each with its own victory music. During a session a quote and some praise stand in the sky, and new ones come every 30 minutes. Every menu is there by name and opens in a place of its own beside the lake, several at a time if you like; at the start all are closed. On breaks there is a breathing lotus in a cove of water lilies, videos and podcasts, stretches, riddles and tiny challenges. The app also has twelve sounds to mix (rain, thunder, a stream, birds, fire, piano, guitar and more), a daily puzzle rotation you can edit, eight small games for breaks, and gentle ways to start when you can't.

There are two versions here:

| | `steady-local/` (recommended) | `index.html` |
|---|---|---|
| Runs | On your Windows PC, as an app in its own window | As a Claude artifact page |
| Camera and focus watch | MediaPipe face, gaze, sleepy-eyes and phone detection, on your PC | Simple face detection in the browser |
| Voice typing | Whisper, on your PC | Claude dictation (cloud) |
| AI coach | Llama 3.2 through Ollama, on your PC, or a built-in offline coach | Claude |
| Data | A JSON file on your PC, with daily backups | Your Claude account or the browser |

## Get the app

It needs a 64-bit Windows 10 or 11, and nothing else: no Node.js, no installer.

1. On GitHub choose **Code**, then **Download ZIP**, and extract it (right-click, Extract All). Or clone it: `git clone https://github.com/Pratham9157/steady-focus-coach.git`
2. Open **Steady.bat** in the folder.

The first start fetches the parts that are too large for GitHub (the window, and the AI models for camera and voice, about 300 MB together) and checks each one. That happens once. Then Steady opens, and puts itself on your desktop and in the Start menu. From then on everything runs on your laptop, also without internet.

Windows may ask about an unknown publisher when you open a file from a ZIP. Choose **Run**, or **More info** and then **Run anyway**. If you would rather look first: `Steady.bat` only starts [steady-local/scripts/setup.ps1](steady-local/scripts/setup.ps1) and the app.

Camera, microphone and your data never leave the laptop; [steady-local/README.md](steady-local/README.md) says how that is enforced. For the full AI coach, install [Ollama](https://ollama.com) and run `ollama pull llama3.2:3b`. To remove Steady, delete the folder (your data is in it, under `steady-local/data`) and the shortcuts.
