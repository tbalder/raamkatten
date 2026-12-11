const { app, BrowserWindow, Tray, Menu, screen, globalShortcut, nativeImage, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

const TOYS = [
  ['ball', 'Bal'],
  ['yarn', 'Bol wol'],
  ['mouse', 'Muis'],
  ['fish', 'Vis'],
  ['box', 'Doos']
];
const DEFAULTS = { count: 4, size: 2, follow: true, mode: 'free' };

let win = null;
let tray = null;
let settings = Object.assign({}, DEFAULTS);
let hidden = false;
let cursorTimer = null;

function settingsFile() { return path.join(app.getPath('userData'), 'instellingen.json'); }
function loadSettings() {
  try { settings = Object.assign({}, DEFAULTS, JSON.parse(fs.readFileSync(settingsFile(), 'utf8'))); }
  catch (e) { settings = Object.assign({}, DEFAULTS); }
}
function saveSettings() {
  try { fs.writeFileSync(settingsFile(), JSON.stringify(settings)); } catch (e) { /* niet erg */ }
}

function send(cmd, data) {
  if (win && !win.isDestroyed()) win.webContents.send('cmd', cmd, data);
}

function workArea() { return screen.getPrimaryDisplay().workArea; }

function placeWindow() {
  if (!win || win.isDestroyed()) return;
  win.setBounds(workArea());
  send('config', settings);
}

function createWindow() {
  const a = workArea();
  win = new BrowserWindow({
    x: a.x, y: a.y, width: a.width, height: a.height,
    transparent: true,
    frame: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    hasShadow: false,
    focusable: false,
    alwaysOnTop: true,
    show: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.setIgnoreMouseEvents(true, { forward: true });
  win.loadFile(path.join(__dirname, 'index.html'));
  win.webContents.on('did-finish-load', () => send('config', settings));
  win.once('ready-to-show', () => { if (!hidden) win.showInactive(); });
}

function startCursorPolling() {
  cursorTimer = setInterval(() => {
    if (!win || win.isDestroyed() || hidden) return;
    const p = screen.getCursorScreenPoint();
    const b = win.getBounds();
    send('cursor', { x: p.x - b.x, y: p.y - b.y });
  }, 33);
}

function changeCount(delta) {
  settings.count = Math.max(0, Math.min(400, settings.count + delta));
  saveSettings();
  send('setcount', settings.count);
  buildMenu();
}

function dropToy(kind, atCursor) {
  if (atCursor && win) {
    const p = screen.getCursorScreenPoint();
    const b = win.getBounds();
    send('toy', { kind, x: p.x - b.x, y: p.y - b.y });
  } else {
    send('toy', { kind });
  }
}

function setHidden(value) {
  hidden = value;
  if (!win || win.isDestroyed()) return;
  if (hidden) win.hide(); else win.showInactive();
  buildMenu();
}

function buildMenu() {
  if (!tray) return;
  const sizes = [[1, 'Mini'], [2, 'Klein'], [3, 'Middel'], [4, 'Groot']];
  const menu = Menu.buildFromTemplate([
    { label: 'Raamkatten · ' + settings.count + (settings.count === 1 ? ' kat' : ' katten'), enabled: false },
    { type: 'separator' },
    { label: 'Kat erbij (+1)', click: () => changeCount(1) },
    { label: 'Kat weg (−1)', click: () => changeCount(-1) },
    { label: '10 katten erbij', click: () => changeCount(10) },
    { label: '10 katten weg', click: () => changeCount(-10) },
    { type: 'separator' },
    { label: 'Zoomies!', click: () => send('zoom') },
    { label: 'Allemaal slapen', click: () => send('sleep') },
    {
      label: 'Speelgoed neerzetten',
      submenu: TOYS.map(([kind, label], i) => ({
        label,
        accelerator: process.platform === 'linux' ? undefined : 'CommandOrControl+Alt+' + (i + 1),
        registerAccelerator: false,
        click: () => dropToy(kind, false)
      })).concat([{ type: 'separator' }, { label: 'Speelgoed opruimen', click: () => send('cleartoys') }])
    },
    { type: 'separator' },
    {
      label: 'Grootte',
      submenu: sizes.map(([value, label]) => ({
        label, type: 'radio', checked: settings.size === value,
        click: () => { settings.size = value; saveSettings(); send('config', settings); buildMenu(); }
      }))
    },
    {
      label: 'Katten volgen mijn cursor', type: 'checkbox', checked: settings.follow,
      click: (item) => { settings.follow = item.checked; saveSettings(); send('config', settings); }
    },
    {
      label: 'Alleen onderaan lopen', type: 'checkbox', checked: settings.mode === 'bottom',
      click: (item) => { settings.mode = item.checked ? 'bottom' : 'free'; saveSettings(); send('config', settings); }
    },
    {
      label: 'Katten verbergen', type: 'checkbox', checked: hidden,
      click: (item) => setHidden(item.checked)
    }
  ].concat(app.isPackaged ? [{
    label: 'Starten met de computer', type: 'checkbox',
    checked: app.getLoginItemSettings().openAtLogin,
    click: (item) => app.setLoginItemSettings({ openAtLogin: item.checked })
  }] : []).concat([
    { type: 'separator' },
    { label: 'Afsluiten', click: () => app.quit() }
  ]));
  tray.setContextMenu(menu);
}

function createTray() {
  let img = nativeImage.createFromPath(path.join(__dirname, 'tray.png'));
  if (process.platform === 'win32' || process.platform === 'linux') img = img.resize({ width: 24, height: 24 });
  else img = img.resize({ width: 18, height: 18 });
  tray = new Tray(img);
  tray.setToolTip('Raamkatten');
  if (process.platform === 'win32') tray.on('click', () => tray.popUpContextMenu());
  buildMenu();
}

function registerShortcuts() {
  TOYS.forEach(([kind], i) => {
    try { globalShortcut.register('CommandOrControl+Alt+' + (i + 1), () => dropToy(kind, true)); } catch (e) { /* bezet */ }
  });
}

if (process.platform === 'linux') app.commandLine.appendSwitch('enable-transparent-visuals');

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.whenReady().then(() => {
    if (app.dock) app.dock.hide();
    loadSettings();
    // Op Linux heeft een doorzichtig venster even tijd nodig.
    setTimeout(() => {
      createWindow();
      createTray();
      registerShortcuts();
      startCursorPolling();
    }, process.platform === 'linux' ? 400 : 0);

    screen.on('display-metrics-changed', placeWindow);
    screen.on('display-added', placeWindow);
    screen.on('display-removed', placeWindow);
  });

  ipcMain.on('interactive', (_event, flag) => {
    if (!win || win.isDestroyed()) return;
    if (flag) win.setIgnoreMouseEvents(false);
    else win.setIgnoreMouseEvents(true, { forward: true });
  });

  app.on('window-all-closed', () => { /* blijf draaien in het systeemvak */ });
  app.on('will-quit', () => { globalShortcut.unregisterAll(); if (cursorTimer) clearInterval(cursorTimer); });
}
