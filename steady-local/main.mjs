// Steady's own window. runtime/Steady.exe (Electron) starts this file. The local server runs inside the same program,
// so there is nothing else to start or to keep open.
//   Steady.exe                     opens Steady
//   Steady.exe --shortcuts         only puts Steady on the desktop and in the Start menu
//   Steady.exe --shortcuts=FOLDER  only puts a shortcut into that folder
import { app, BrowserWindow, dialog, ipcMain, Menu, screen, session, shell } from 'electron';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url)), ID = 'Steady.FocusCoach', ICON = join(ROOT, 'app', 'icon.ico');
const PROFILE = process.env.STEADY_PROFILE || join(ROOT, 'profile'), PLACE = join(PROFILE, 'window.json'); // what the window itself remembers. Your data is in data/
mkdirSync(PROFILE, { recursive: true });
app.setName('Steady'); app.setPath('userData', PROFILE); app.setAppUserModelId(ID);

/* ---------- shortcuts ---------- */
const link = { target: process.execPath, cwd: ROOT, args: '', icon: ICON, iconIndex: 0, description: 'Steady focus coach (runs on this PC)', appUserModelId: ID };
const desktop = () => join(app.getPath('desktop'), 'Steady.lnk'), startMenu = () => join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Steady.lnk');
const put = file => shell.writeShortcutLink(file, existsSync(file) ? 'replace' : 'create', link);
// A shortcut made by an older version, or for a folder that has since moved, is brought up to date. A missing one stays missing
function mend(file) {
  try { const l = shell.readShortcutLink(file); if (l.description === link.description && (!existsSync(l.target) || l.args.includes(join(ROOT, 'server.mjs')))) put(file); } catch { /* there is none */ }
}

/* ---------- the window ---------- */
let win = null, base = '', leaving = 0, gone = false;
const own = url => url === base || url.startsWith(base + '/');

function lock(s) { // only Steady's own page, and only what it needs. Nothing goes to the internet
  const may = new Set(['media', 'notifications', 'clipboard-sanitized-write']);
  s.setPermissionRequestHandler((wc, what, answer, d) => answer(may.has(what) && own(d.requestingUrl || wc.getURL())));
  s.setPermissionCheckHandler((wc, what, origin) => may.has(what) && own(origin.replace(/\/$/, '')));
  s.webRequest.onBeforeRequest((d, answer) => answer({ cancel: !own(d.url) && !/^(blob|data|devtools):/.test(d.url) }));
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
  win.once('ready-to-show', () => { if (at.max) win.maximize(); win.show(); });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:\/\//i.test(url)) shell.openExternal(url); return { action: 'deny' }; }); // links open in your browser
  win.webContents.on('will-navigate', e => { if (!own(e.url)) e.preventDefault(); });
  // Closing: the window goes away at once, and the program a moment later, when the last change is saved
  win.on('close', e => {
    if (gone) return; e.preventDefault(); if (leaving) return;
    try { writeFileSync(PLACE, JSON.stringify({ ...win.getNormalBounds(), max: win.isMaximized() })); } catch { /* then it opens in its usual place */ }
    win.hide(); win.webContents.setAudioMuted(true);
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
      if (!process.env.STEADY_PROFILE) { mend(desktop()); mend(startMenu()); }
      await open(settled);
    } catch (e) { console.error(e); dialog.showErrorBox('Steady could not start', String(e.message || e)); app.exit(1); }
  });
}
