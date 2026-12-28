# Steady

**A calm focus coach that lives on your laptop.**

![Steady during a focus session: a tree of light over a lake at dusk, with the task and the timer below it](docs/focus.jpg)

Steady is a Windows app for people who keep losing their days: late mornings, late nights, and hours that slip away. It opens on a quiet lake at dusk. You pick one task and start the timer, and the lake keeps you company until you're done.

There is no account and no sign-up. The camera, your voice, your tasks and your thoughts stay on your laptop.

**Contents:** [Install](#install) · [Your first day](#your-first-day) · [What it can do for you](#what-it-can-do-for-you) · [Two optional extras](#two-optional-extras) · [Privacy](#privacy) · [Help](#help)

## Install

You need Windows 10 or 11 (64-bit), an internet connection for the first start, and about 1.5 GB of free space. Nothing else has to be installed first.

1. On this page choose **Code**, then **Download ZIP**. Right-click the file and choose **Extract All**.

   With git instead: `git clone https://github.com/Pratham9157/steady-focus-coach.git`
2. Open **Steady.bat** in the folder.
3. Wait a few minutes. The first start downloads the parts that are too large for GitHub, about 740 MB. This happens only once.

Steady then opens by itself and puts an icon on your desktop and in the Start menu. Use that icon from now on.

> **Windows warns about an unknown publisher?** It does that with files from a ZIP. Choose **Run**, or **More info** and then **Run anyway**. If you'd rather look first: `Steady.bat` only starts [setup.ps1](steady-local/scripts/setup.ps1) and then the app.

## Your first day

1. **Settings** (top right): set your wake-up time, your bedtime and how many minutes you want to focus each day.
2. **Tasks**: write down what you want to get done, and click the one you'll begin with.
3. **Start focus**: choose a length on the ruler above the button and go. Can't face it? Press **Just 2 minutes** instead.
4. **Break**: rest for 5, 10 or 20 minutes, then go back with one click.
5. **Close the day** (under Habits): one line about today and three tasks for tomorrow, so the morning starts with a plan.

The bar at the bottom holds every menu. Click a button to open its panel and click it again to close it. You can keep several open at once.

![Planning a session, with the tasks on the left and the sounds on the right](docs/plan.jpg)

## What it can do for you

<table>
<tr>
<td width="33%" valign="top">
<img src="docs/icons/run.svg" width="40" alt="">
<p><b>Can't get started?</b><br>Two minutes is a real session here, and a short warm-up can carry you into a longer one.</p>
</td>
<td width="33%" valign="top">
<img src="docs/icons/chat.svg" width="40" alt="">
<p><b>Not sure where to begin?</b><br>Ask the coach to plan your day or fix your sleep. Type or speak, and it can answer out loud.</p>
</td>
<td width="33%" valign="top">
<img src="docs/icons/sun.svg" width="40" alt="">
<p><b>Mornings slipping away?</b><br>Check in when you get up and when you go to bed, and watch the times settle.</p>
</td>
</tr>
<tr>
<td width="33%" valign="top">
<img src="docs/icons/lamp.svg" width="40" alt="">
<p><b>Having thoughts while studying?</b><br>Park them as lanterns on the lake and carry on. Click one when you're done with it, for a little surprise.</p>
</td>
<td width="33%" valign="top">
<img src="docs/icons/note.svg" width="40" alt="">
<p><b>Too quiet, or too loud?</b><br>Mix twelve sounds: rain, a stream, birds, a fire, piano, guitar and more.</p>
</td>
<td width="33%" valign="top">
<img src="docs/icons/cam.svg" width="40" alt="">
<p><b>Is your phone calling?</b><br>Switch on the camera, and Steady reminds you gently when you pick it up or get sleepy. Only during a session, and it records nothing.</p>
</td>
</tr>
<tr>
<td width="33%" valign="top">
<img src="docs/icons/tree.svg" width="40" alt="">
<p><b>Completed a task?</b><br>Tick it off, and keep an eye on the tree. Look again when you come back tomorrow.</p>
</td>
<td width="33%" valign="top">
<img src="docs/icons/star.svg" width="40" alt="">
<p><b>Reached the end of a session?</b><br>Leave the sound on and don't click away too fast. It isn't the same every time.</p>
</td>
<td width="33%" valign="top">
<img src="docs/icons/bars.svg" width="40" alt="">
<p><b>Wondering if it's working?</b><br>See your last two weeks, your streak and your badges. Reach your daily goal, and something appears over that day.</p>
</td>
</tr>
<tr>
<td width="33%" valign="top">
<img src="docs/icons/lotus.svg" width="40" alt="">
<p><b>Need a break that ends?</b><br>Breathe with a flower of light, stretch, or solve a riddle. Then one click takes you back.</p>
</td>
<td width="33%" valign="top">
<img src="docs/icons/puzzle.svg" width="40" alt="">
<p><b>Want something to play?</b><br>A new puzzle for every break, and eight small games that close when your break does.</p>
</td>
<td width="33%" valign="top">
<img src="docs/icons/play.svg" width="40" alt="">
<p><b>Want to watch something?</b><br>Short videos that fit your break, inside Steady, so you don't end up on YouTube for an hour. Songs too, if you ask.</p>
</td>
</tr>
</table>

The rest is for you to find.

![A break, with a puzzle and the quick games open](docs/break.jpg)

## Two optional extras

Steady works without either of them.

### A smarter coach

The built-in coach works from your own numbers. For real conversations, install a free AI model that runs on your laptop:

1. Install [Ollama](https://ollama.com).
2. Open a terminal and run `ollama pull llama3.2:3b` (about 2 GB, once).

Steady finds it by itself.

### Search all of YouTube

The search box under **Break → Videos** looks through Steady's own videos right away. To search all of YouTube, add a free key from Google:

1. Open [YouTube Data API v3](https://console.cloud.google.com/apis/library/youtube.googleapis.com), sign in, create a project if it asks for one, and press **Enable**.
2. Open [Credentials](https://console.cloud.google.com/apis/credentials), choose **Create credentials**, then **API key**.
3. In Steady open **Break → Videos**, press **Add YouTube API key** and paste the key. The same button is in Settings.

That gives you 100 searches a day. The key stays on your laptop. Treat it like a password. Songs are included, except those whose owners don't allow them outside YouTube.

## Privacy

| | Where it goes |
|---|---|
| Camera and microphone | Nowhere. Everything is worked out on your laptop, and nothing is recorded |
| Tasks, thoughts, habits, sleep, coach chats | A file on your laptop, with daily backups |
| Videos | They come from YouTube, which sees what you watch and your internet address, as on its own website |
| Words you search for | To Google, only if you added a key |

After the first start, only the videos need the internet. The details, and how this is enforced, are in [steady-local/README.md](steady-local/README.md).

## Help

- **The first start stopped halfway.** Open `Steady.bat` again. It goes on where it stopped.
- **The camera stays dark.** In Windows, open Settings → Privacy & security → Camera, and allow desktop apps to use it.
- **You moved or renamed the folder.** Open `Steady.bat` once. That repairs the icons.
- **You want a newer version.** With git, run `git pull`. With a ZIP, close Steady, extract the new ZIP and copy your `steady-local/data` folder into it. Then open `Steady.bat`.
- **You want to remove Steady.** Delete the folder and the two icons. Your data is inside the folder, so save `steady-local/data` first if you want to keep it.

More answers are in [steady-local/README.md](steady-local/README.md#troubleshooting). Something else is wrong? [Open an issue](https://github.com/Pratham9157/steady-focus-coach/issues).

The app is in `steady-local/`. The `index.html` next to it is an older version that ran as a page inside Claude, and you don't need it. Recordings, typefaces and design parts by others are listed in [THIRD-PARTY.md](steady-local/THIRD-PARTY.md).
