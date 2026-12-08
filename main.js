const path = require('path');
const fs = require('fs');
const { app, BrowserWindow, ipcMain, screen, Tray, Menu, nativeImage } = require('electron');

const DATA_DIR = path.join(__dirname, 'data');
const STATE_PATH = path.join(DATA_DIR, 'state.json');
fs.mkdirSync(DATA_DIR, { recursive: true });
app.setPath('userData', path.join(DATA_DIR, 'userData'));
app.setPath('sessionData', path.join(DATA_DIR, 'sessionData'));

let mainWindow = null;
let tray = null;

let appState = {
  theme: 'obsidian', // cream | obsidian | clear
  mode: 'clock',     // clock | offwork | salary
  soundEnabled: true,
  alwaysOnTop: true,
  workStart: '09:00',
  workEnd: '18:00',
  monthlySalary: 15000,
  workDaysPerMonth: 21.75,
  pos: null
};

function loadState() {
  try {
    if (fs.existsSync(STATE_PATH)) {
      appState = Object.assign({}, appState, JSON.parse(fs.readFileSync(STATE_PATH, 'utf8')));
    }
  } catch {}
}

function persistState() {
  try {
    fs.writeFileSync(STATE_PATH, JSON.stringify(appState, null, 2), 'utf8');
  } catch {}
}

function createWindow() {
  const area = screen.getPrimaryDisplay().workArea;
  const winW = 430;
  const winH = 340;
  const x = appState.pos && typeof appState.pos.x === 'number' ? appState.pos.x : area.x + area.width - winW - 40;
  const y = appState.pos && typeof appState.pos.y === 'number' ? appState.pos.y : area.y + area.height - winH - 36;

  mainWindow = new BrowserWindow({
    title: '',
    icon: path.join(__dirname, 'assets', 'icon.png'),
    x,
    y,
    width: winW,
    height: winH,
    transparent: true,
    frame: false,
    resizable: false,
    skipTaskbar: true,
    alwaysOnTop: appState.alwaysOnTop,
    hasShadow: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });
  mainWindow.on('page-title-updated', (e) => e.preventDefault());
  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));
}

function createTray() {
  try {
    const iconPath = path.join(__dirname, 'assets', 'icon.png');
    const icon = fs.existsSync(iconPath)
      ? nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 })
      : nativeImage.createEmpty();
    tray = new Tray(icon);
    tray.setToolTip('Flip-Cat (F-01) 机械翻页钟 & 摸鱼仪表盘');
    const sendCmd = (cmd) => mainWindow && mainWindow.webContents.send('demo-command', cmd);
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: '显示 Flip-Cat', click: () => mainWindow && mainWindow.show() },
      { type: 'separator' },
      { label: '机身：曜石黑胶', click: () => sendCmd({ action: 'theme', theme: 'obsidian' }) },
      { label: '机身：奶油复古白', click: () => sendCmd({ action: 'theme', theme: 'cream' }) },
      { label: '机身：透明探索版', click: () => sendCmd({ action: 'theme', theme: 'clear' }) },
      { type: 'separator' },
      { label: '退出 Flip-Cat', click: () => app.quit() }
    ]));
  } catch {}
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.whenReady().then(() => {
    const verifyArg = process.argv.find((a) => a.startsWith('--verify-shots='));
    if (!verifyArg) loadState();
    createWindow();
    createTray();

    ipcMain.handle('get-state', () => appState);
    ipcMain.handle('save-state', (_e, patch) => {
      if (patch && typeof patch === 'object') {
        appState = Object.assign({}, appState, patch);
        if (typeof patch.alwaysOnTop === 'boolean' && mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.setAlwaysOnTop(appState.alwaysOnTop);
        }
        if (!verifyArg) persistState();
      }
      return appState;
    });

    ipcMain.on('move-window', (_e, { dx, dy }) => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      const [x, y] = mainWindow.getPosition();
      const nx = Math.round(x + dx);
      const ny = Math.round(y + dy);
      mainWindow.setPosition(nx, ny);
      appState.pos = { x: nx, y: ny };
      if (!verifyArg) persistState();
    });

    ipcMain.on('quit-app', () => app.quit());

    if (verifyArg) {
      const outDir = verifyArg.slice('--verify-shots='.length);
      fs.mkdirSync(outDir, { recursive: true });
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      mainWindow.webContents.once('did-finish-load', async () => {
        try {
          await wait(500);
          fs.writeFileSync(path.join(outDir, 'fc_01_obsidian_clock.png'), (await mainWindow.webContents.capturePage()).toPNG());
          mainWindow.webContents.send('demo-command', { action: 'mode', mode: 'offwork' });
          mainWindow.webContents.send('demo-command', { action: 'theme', theme: 'cream' });
          await wait(450);
          fs.writeFileSync(path.join(outDir, 'fc_02_cream_offwork.png'), (await mainWindow.webContents.capturePage()).toPNG());
          mainWindow.webContents.send('demo-command', { action: 'mode', mode: 'salary' });
          await wait(450);
          fs.writeFileSync(path.join(outDir, 'fc_03_cream_salary.png'), (await mainWindow.webContents.capturePage()).toPNG());
          mainWindow.webContents.send('demo-command', { action: 'theme', theme: 'clear' });
          await wait(400);
          fs.writeFileSync(path.join(outDir, 'fc_04_clear_salary.png'), (await mainWindow.webContents.capturePage()).toPNG());
        } finally {
          app.quit();
        }
      });
    }
  });
}
