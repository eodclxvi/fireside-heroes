const { app, BrowserWindow, Menu, dialog, ipcMain, session, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { Store } = require('./store');

const PAGE = path.join(__dirname, '..', 'app', 'index.html');
const BUNDLED = path.join(__dirname, '..', 'app', 'rules.json'); // only in private builds
let win, store;

if (process.env.FIRESIDE_DATA) app.setPath('userData', process.env.FIRESIDE_DATA);
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(start);
}

function start() {
  store = new Store(path.join(app.getPath('userData'), 'data'));
  // The page only needs to copy text. Refuse everything else.
  const allowed = p => p === 'clipboard-sanitized-write';
  session.defaultSession.setPermissionRequestHandler((_, p, done) => done(allowed(p)));
  session.defaultSession.setPermissionCheckHandler((_, p) => allowed(p));
  menu();
  open();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) open(); });
}
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

function open() {
  win = new BrowserWindow({
    width: 1180, height: 860, minWidth: 380, minHeight: 520, show: false, backgroundColor: '#12382f', autoHideMenuBar: true,
    icon: process.platform === 'linux' ? path.join(__dirname, '..', 'app', 'icon.png') : undefined,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  win.once('ready-to-show', () => win.show());
  win.on('closed', () => { win = null; });
  const outside = url => { if (url.startsWith('https://')) shell.openExternal(url); };
  win.webContents.setWindowOpenHandler(({ url }) => { outside(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { e.preventDefault(); outside(url); });
  win.loadFile(PAGE);
}

function menu() {
  const mac = process.platform === 'darwin';
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(mac ? [{ role: 'appMenu' }] : []),
    { label: 'File', submenu: [{ label: 'Open the save folder', click: openFolder }, { type: 'separator' }, { role: mac ? 'close' : 'quit' }] },
    { role: 'editMenu' },
    { label: 'View', submenu: [{ role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }, { role: 'toggleDevTools' }] },
    { role: 'windowMenu' },
  ]));
}

function openFolder() { fs.mkdirSync(store.dir, { recursive: true }); return shell.openPath(store.dir); }

ipcMain.handle('start', () => {
  const out = { version: app.getVersion(), saved: null, rules: null, error: '' };
  try { out.saved = store.loadCharacters(); } catch (e) { out.error = e.message; }
  try { out.rules = store.loadRules(BUNDLED); } catch (e) { out.error = e.message; }
  return out;
});
ipcMain.handle('save', (_, text) => { try { store.saveCharacters(text); return true; } catch { return false; } });
ipcMain.handle('folder', openFolder);
ipcMain.handle('export', async (_, name, text) => {
  const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('documents'), path.basename(String(name))), filters: [{ name: 'Character', extensions: ['json'] }] });
  if (r.canceled) return false;
  fs.writeFileSync(r.filePath, String(text));
  return true;
});
ipcMain.handle('rules', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Choose a rules file', properties: ['openFile'], filters: [{ name: 'Rules file', extensions: ['json'] }] });
  if (r.canceled) return null;
  try { store.installRules(r.filePaths[0]); } catch (e) { return { error: e.message }; }
  win.webContents.reload();
  return {};
});
