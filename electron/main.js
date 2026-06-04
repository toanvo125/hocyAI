const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 700,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    titleBarStyle: 'default',
    title: 'HocyAI – Mô phỏng kỹ thuật X-quang',
  });

  // In dev mode load from webpack dev server, otherwise from dist
  const isDev = process.env.ELECTRON_DEV === '1' || !fs.existsSync(path.join(__dirname, '../dist/bundle.js'));

  if (isDev && process.env.ELECTRON_DEV === '1') {
    mainWindow.loadURL('http://localhost:3000');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../src/index.html'));
  }
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

// ── IPC: render X-ray image ────────────────────────────────────────────────
ipcMain.handle('render-xray', async (event, params) => {
  const { projection, kvp, mas, sid, grid, outputPath } = params;
  const outFile = outputPath || path.join(os.tmpdir(), `xray_${Date.now()}.png`);
  const pythonPath = process.env.PYTHON_PATH || 'python3';
  const scriptPath = path.join(__dirname, '../xray_engine/render.py');

  return new Promise((resolve, reject) => {
    const args = [
      scriptPath,
      '--projection', projection,
      '--kvp', String(kvp),
      '--mas', String(mas),
      '--sid', String(sid),
      '--grid', grid ? '1' : '0',
      '--output', outFile,
    ];

    const proc = spawn(pythonPath, args, {
      cwd: path.join(__dirname, '..'),
    });

    let stderr = '';
    proc.stderr.on('data', (d) => { stderr += d.toString(); });

    proc.on('close', (code) => {
      if (code === 0 && fs.existsSync(outFile)) {
        // Convert to data URL so renderer can display without file:// restrictions
        const data = fs.readFileSync(outFile);
        const dataUrl = `data:image/png;base64,${data.toString('base64')}`;
        resolve({ success: true, dataUrl, path: outFile });
      } else {
        resolve({ success: false, error: stderr || `Process exited with code ${code}` });
      }
    });

    proc.on('error', (err) => {
      resolve({ success: false, error: err.message });
    });
  });
});

// ── IPC: get projections data ──────────────────────────────────────────────
ipcMain.handle('get-projections', async () => {
  // Just signal renderer to use its bundled data
  return { success: true };
});
