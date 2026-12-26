'use strict';

const { app, BrowserWindow, dialog, shell } = require('electron');
const { spawn } = require('child_process');
const http = require('http');
const net = require('net');
const path = require('path');
const fs = require('fs');

// Ensure single instance of VASCULAB runs at a time
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

let mainWindow = null;
let serverProcess = null;
let isQuitting = false;

function findFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : 3000;
      srv.close(() => resolve(port));
    });
  });
}

function waitForServer(url, timeoutMs = 25000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      if (isQuitting) {
        reject(new Error('Application closing.'));
        return;
      }
      const req = http.get(url, (res) => {
        res.resume();
        if (res.statusCode && res.statusCode >= 200 && res.statusCode < 500) {
          resolve();
        } else if (Date.now() - started > timeoutMs) {
          reject(new Error(`Embedded server responded with status ${res.statusCode}.`));
        } else {
          setTimeout(attempt, 200);
        }
      });
      req.on('error', () => {
        if (Date.now() - started > timeoutMs) {
          reject(new Error('Embedded VASCULAB server did not become ready in time.'));
        } else {
          setTimeout(attempt, 200);
        }
      });
      req.end();
    };
    attempt();
  });
}

function resolveStandaloneRoot() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'app-server');
  }
  return path.join(__dirname, '..', 'desktop-dist');
}

function stopEmbeddedServer() {
  if (serverProcess && !serverProcess.killed) {
    try {
      serverProcess.kill('SIGTERM');
    } catch {
      // Ignore termination errors during shutdown
    }
    serverProcess = null;
  }
}

async function startEmbeddedServer(port) {
  const serverRoot = resolveStandaloneRoot();
  const serverEntry = path.join(serverRoot, 'server.js');
  if (!fs.existsSync(serverEntry)) {
    throw new Error(
      `Packaged server entry not found at ${serverEntry}. Rebuild the desktop bundle using "npm run desktop:prepare".`
    );
  }

  // Launch Next.js standalone server using Electron's embedded Node runtime
  // (no system Node.js installation required for Windows end users).
  serverProcess = spawn(process.execPath, [serverEntry], {
    cwd: serverRoot,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      NODE_ENV: 'production',
      HOSTNAME: '127.0.0.1',
      PORT: String(port),
      NEXT_TELEMETRY_DISABLED: '1',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });

  serverProcess.on('exit', (code) => {
    if (!isQuitting && code !== 0 && code !== null) {
      dialog.showErrorBox(
        'VASCULAB server stopped',
        `The local VASCULAB engine exited unexpectedly (code ${code}). Restart the application.`
      );
      app.quit();
    }
  });

  await waitForServer(`http://127.0.0.1:${port}/`);
}

function createMainWindow(url) {
  const iconPath = path.join(__dirname, 'icon.ico');
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    title: 'VASCULAB',
    backgroundColor: '#f6f8f7',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Restrict external links to HTTPS opened in the user's default browser
  mainWindow.webContents.setWindowOpenHandler(({ url: targetUrl }) => {
    try {
      const parsed = new URL(targetUrl);
      if (parsed.protocol === 'https:') {
        void shell.openExternal(parsed.toString());
      }
    } catch {
      // Ignore malformed URLs
    }
    return { action: 'deny' };
  });

  mainWindow.once('ready-to-show', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  void mainWindow.loadURL(url);
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.whenReady().then(async () => {
  try {
    const port = await findFreePort();
    const url = `http://127.0.0.1:${port}`;
    await startEmbeddedServer(port);
    createMainWindow(url);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    dialog.showErrorBox(
      'Could not start VASCULAB',
      `VASCULAB encountered a startup error:\n\n${message}\n\nCheck that antivirus software is not blocking the local loopback server.`
    );
    stopEmbeddedServer();
    app.quit();
  }
});

app.on('before-quit', () => {
  isQuitting = true;
  stopEmbeddedServer();
});

app.on('window-all-closed', () => {
  isQuitting = true;
  stopEmbeddedServer();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
