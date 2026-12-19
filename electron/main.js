import { app, BrowserWindow } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#050508',
    title: 'СИСТЕМА',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.once('ready-to-show', () => win.show());
  win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  watchDist(win);
  return win;
}

// Пересборка dist должна доходить до открытого окна без ручного Ctrl+R.
function watchDist(win) {
  const distDir = path.join(__dirname, '..', 'dist');
  let timer = null;
  try {
    fs.watch(distDir, { recursive: true }, (_event, filename) => {
      if (!filename || !/\.(html|js|css)$/.test(filename)) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!win.isDestroyed()) win.webContents.reload();
      }, 400);
    });
  } catch {
    // fs.watch недоступен — остаётся ручная перезагрузка Ctrl+R
  }
}

app.whenReady().then(() => {
  let win = createWindow();
  app.on('second-instance', () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) win = createWindow();
  });
});

app.on('window-all-closed', () => {
  app.quit();
});
