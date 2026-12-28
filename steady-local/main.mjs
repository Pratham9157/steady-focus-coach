// Steady's own window. runtime/Steady.exe (Electron) starts this file. The local server runs inside the same program,
// so there is nothing else to start or to keep open.
//   Steady.exe                     opens Steady
//   Steady.exe --shortcuts         only puts Steady on the desktop and in the Start menu
//   Steady.exe --shortcuts=FOLDER  only puts a shortcut into that folder
import { app, BrowserWindow, dialog, ipcMain, Menu, screen, session, shell } from 'electron';
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url)), ID = 'Steady.FocusCoach', TOAST = '{6FC268E9-9250-460A-A9AC-F04494FCFB03}', ICON = join(ROOT, 'app', 'icon.ico');
const PROFILE = process.env.STEADY_PROFILE || join(ROOT, 'profile'), PLACE = join(PROFILE, 'window.json'); // what the window itself remembers. Your data is in data/
mkdirSync(PROFILE, { recursive: true });
app.commandLine.appendSwitch('disable-features', 'HardwareMediaKeyHandling,MediaSessionService'); // the play and pause keys stay with your music player
app.setName('Steady'); app.setPath('userData', PROFILE); app.setAppUserModelId(ID); app.setToastActivatorCLSID(TOAST);

/* ---------- shortcuts ---------- */
const link = { target: process.execPath, cwd: dirname(process.execPath), args: '', icon: ICON, iconIndex: 0, description: 'Steady focus coach (runs on this PC)', appUserModelId: ID, toastActivatorClsid: TOAST }; // with another cwd or toastActivatorClsid, the first notification would replace the shortcut with a plain one
const desktop = () => join(app.getPath('desktop'), 'Steady.lnk'), startMenu = () => join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Steady.lnk');
const put = file => shell.writeShortcutLink(file, existsSync(file) ? 'replace' : 'create', link);
// A shortcut made or changed by an older version, or for a folder that has since moved, is brought up to date. A missing one stays missing
function mend(file) {
  try { const l = shell.readShortcutLink(file), mine = l.target.toLowerCase() === process.execPath.toLowerCase(); if (mine ? l.toastActivatorClsid !== TOAST || l.cwd !== link.cwd : l.description === link.description && (!existsSync(l.target) || l.args.includes(join(ROOT, 'server.mjs')))) put(file); } catch { /* there is none */ }
}
// Before setup gave the program its own name, the first notification made Windows add a second entry, called Electron
function tidy() { const file = join(dirname(startMenu()), 'Electron.lnk'); try { if (shell.readShortcutLink(file).target.toLowerCase() === process.execPath.toLowerCase()) unlinkSync(file); } catch { /* there is none */ } }

/* ---------- the window ---------- */
let win = null, base = '', leaving = 0, gone = false;
const own = url => url === base || url.startsWith(base + '/');

// Only Steady's own page, and only what it needs. Nothing goes to the internet, except the player of a video that you start on
// your break: YouTube's own, in a frame that can load YouTube's files and fill the screen, and nothing else (no camera, no microphone)
const TUBE = 'https://www.youtube-nocookie.com', player = url => url.startsWith(TUBE + '/embed/');
const FILES = /^https:\/\/(www\.youtube-nocookie\.com|[\w.-]+\.googlevideo\.com|i\.ytimg\.com|yt3\.ggpht\.com|fonts\.gstatic\.com|www\.gstatic\.com|www\.google\.com|jnn-pa\.googleapis\.com)\//;
function lock(s) {
  const may = new Set(['media', 'clipboard-sanitized-write', 'fullscreen']); if (!process.env.STEADY_PROFILE) may.add('notifications'); // from a trial copy, a notification would point your Start menu entry to that copy
  s.setPermissionRequestHandler((wc, what, answer, d) => { const from = d.requestingUrl || wc.getURL(); answer(may.has(what) && own(from) || what === 'fullscreen' && from.startsWith(TUBE)); });
  s.setPermissionCheckHandler((wc, what, origin) => { const from = origin.replace(/\/$/, ''); return may.has(what) && own(from) || what === 'fullscreen' && from === TUBE; });
  s.webRequest.onBeforeRequest((d, answer) => answer({ cancel: !(own(d.url) || /^(blob|data|devtools):/.test(d.url) || (d.resourceType === 'subFrame' ? player(d.url) : d.frame?.origin === TUBE && FILES.test(d.url))) }));
}
function place() { // where the window was last time, if that is still on a screen
  try {
    const b = JSON.parse(readFileSync(PLACE, 'utf8')), a = screen.getDisplayMatching(b).workArea;
    if (b.x < a.x + a.width - 120 && b.x + b.width > a.x + 120 && b.y >= a.y - 8 && b.y < a.y + a.height - 80) return b;
  } catch { /* first start */ }
  const a = screen.getPrimaryDisplay().workArea; return { width: Math.min(1280, a.width), height: Math.min(860, a.height) };
}
function front() { if (!win) return; if (leaving) { clearTimeout(leaving); leaving = 0; win.webContents.setAudioMuted(false); } if (win.isMinimized()) win.restore(); win.show(); win.focus(); }

async function open(settled) {
  const at = place();
  win = new BrowserWindow({
    ...at, minWidth: 360, minHeight: 480, show: false, title: 'Steady', icon: ICON, backgroundColor: '#150d33',
    titleBarStyle: 'hidden', titleBarOverlay: { color: '#00000000', symbolColor: '#f3ebff', height: 56 }, // the sky goes on behind the three buttons
    webPreferences: { preload: join(ROOT, 'preload.cjs'), sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false },
  });
  win.setAppDetails({ appId: ID, appIconPath: ICON, appIconIndex: 0, relaunchCommand: `"${process.execPath}"`, relaunchDisplayName: 'Steady' }); // the taskbar takes name and picture from here, and needs no shortcut for them
  win.once('ready-to-show', () => { if (at.max) win.maximize(); win.show(); });
  win.webContents.setWindowOpenHandler(({ url, referrer }) => { if (/^https?:\/\//i.test(url) && !referrer.url.startsWith(TUBE)) shell.openExternal(url); return { action: 'deny' }; }); // links open in your browser, those in a video nowhere
  win.webContents.on('will-frame-navigate', e => { if (e.isMainFrame ? !own(e.url) : !player(e.url)) e.preventDefault(); });
  // Closing: the window goes away at once, and the program a moment later, when the last change is saved
  win.on('close', e => {
    if (gone) return; e.preventDefault(); if (leaving) return;
    try { writeFileSync(PLACE, JSON.stringify({ ...win.getNormalBounds(), max: win.isMaximized() })); } catch { /* then it opens in its usual place */ }
    win.hide(); win.webContents.setAudioMuted(true);
    if (!process.env.STEADY_PROFILE) { mend(desktop()); mend(startMenu()); tidy(); } // only now: with a shortcut that changes while the window is open, Windows can lose the picture in the taskbar
    leaving = setTimeout(async () => { await settled(); gone = true; win.destroy(); }, 1700);
  });
  win.on('session-end', () => { gone = true; });
  await win.loadURL(base + '/');
}

const only = process.argv.find(a => a === '--shortcuts' || a.startsWith('--shortcuts='));
if (only) app.whenReady().then(() => { const dir = only.split('=')[1]; const ok = (dir ? [join(dir, 'Steady.lnk')] : [desktop(), startMenu()]).map(put).every(Boolean); app.exit(ok ? 0 : 1); });
else if (!app.requestSingleInstanceLock()) app.quit(); // Steady is open already. That one comes to the front
else {
  app.on('second-instance', front); ipcMain.on('front', front);
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(async () => {
    // no menu bar, but these keys work: F11, Ctrl + and Ctrl -, Ctrl 0, Ctrl R
    Menu.setApplicationMenu(Menu.buildFromTemplate([{ label: 'View', submenu: [{ role: 'togglefullscreen' }, { role: 'zoomIn' }, { role: 'zoomIn', accelerator: 'CommandOrControl+=' }, { role: 'zoomOut' }, { role: 'resetZoom' }, { role: 'reload' }] }]));
    try {
      const { start, settled } = await import('./server.mjs'); base = await start(); lock(session.defaultSession);
      await open(settled);
    } catch (e) { console.error(e); dialog.showErrorBox('Steady could not start', String(e.message || e)); app.exit(1); }
  });
}
