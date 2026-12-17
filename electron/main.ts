import { app, BrowserWindow, clipboard, dialog, ipcMain, nativeImage, protocol, shell } from 'electron';
import { randomUUID } from 'node:crypto';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { Readable } from 'node:stream';
import sharp from 'sharp';
import type { AppSettings, ClipboardImageRequest, OptimizationRequest, ProbedMedia } from '../src/types/squeeze';
import { checkEngineHealth } from './services/binaries';
import { probeMediaFile } from './services/probe';
import { cancelAllJobs, cancelJob, enqueueOptimization } from './services/queueManager';
import { loadSettings, saveSettings } from './services/settings';

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'squeeze-media',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      stream: true,
      bypassCSP: false,
    },
  },
]);

let mainWindow: BrowserWindow | null = null;
const allowedMediaByToken = new Map<string, string>();
const tokenByFilePath = new Map<string, string>();

const isDev = !app.isPackaged && Boolean(process.env.VITE_DEV_SERVER_URL || !existsSync(join(__dirname, '../dist/index.html')));

function getIconPath(): string {
  const iconFile = process.platform === 'win32' ? 'icon.ico' : 'icon.png';
  return join(__dirname, '..', 'assets', iconFile);
}

function registerAllowedMediaUrl(filePath: string): string {
  const existing = tokenByFilePath.get(filePath);
  if (existing) return `squeeze-media://local/${existing}`;

  const token = randomUUID();
  allowedMediaByToken.set(token, filePath);
  tokenByFilePath.set(filePath, token);
  return `squeeze-media://local/${token}`;
}

function getMimeType(filePath: string): string {
  switch (extname(filePath).toLowerCase()) {
    case '.mp4':
    case '.m4v':
      return 'video/mp4';
    case '.webm':
      return 'video/webm';
    case '.mov':
      return 'video/quicktime';
    case '.mkv':
      return 'video/x-matroska';
    case '.avi':
      return 'video/x-msvideo';
    case '.png':
      return 'image/png';
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.webp':
      return 'image/webp';
    case '.avif':
      return 'image/avif';
    case '.gif':
      return 'image/gif';
    default:
      return 'application/octet-stream';
  }
}

function registerMediaProtocol(): void {
  protocol.handle('squeeze-media', (request) => {
    try {
      const parsed = new URL(request.url);
      const token = parsed.pathname.replace(/^\/+/, '');
      const filePath = allowedMediaByToken.get(token);

      if (!filePath || !existsSync(filePath)) {
        return new Response('Not found', { status: 404 });
      }

      const stat = statSync(filePath);
      const total = stat.size;
      const mimeType = getMimeType(filePath);
      const rangeHeader = request.headers.get('range');

      if (rangeHeader) {
        const match = rangeHeader.match(/bytes=(\d*)-(\d*)/);
        if (match) {
          const start = match[1] ? Number(match[1]) : 0;
          const end = match[2] ? Math.min(total - 1, Number(match[2])) : total - 1;
          if (start >= total || start > end) {
            return new Response(null, {
              status: 416,
              headers: { 'Content-Range': `bytes */${total}` },
            });
          }

          const nodeStream = createReadStream(filePath, { start, end });
          const webStream = Readable.toWeb(nodeStream) as ReadableStream;
          return new Response(webStream, {
            status: 206,
            headers: {
              'Content-Type': mimeType,
              'Content-Length': String(end - start + 1),
              'Content-Range': `bytes ${start}-${end}/${total}`,
              'Accept-Ranges': 'bytes',
            },
          });
        }
      }

      const nodeStream = createReadStream(filePath);
      const webStream = Readable.toWeb(nodeStream) as ReadableStream;
      return new Response(webStream, {
        status: 200,
        headers: {
          'Content-Type': mimeType,
          'Content-Length': String(total),
          'Accept-Ranges': 'bytes',
        },
      });
    } catch {
      return new Response('Internal error', { status: 500 });
    }
  });
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 920,
    height: 700,
    minWidth: 760,
    minHeight: 560,
    frame: false,
    title: 'Squeeze',
    backgroundColor: '#12151A',
    icon: existsSync(getIconPath()) ? getIconPath() : undefined,
    webPreferences: {
      preload: join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  if (isDev) {
    const devUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5174';
    void mainWindow.loadURL(devUrl);
  } else {
    void mainWindow.loadFile(join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function registerIpcHandlers(): void {
  ipcMain.handle('window:minimize', () => {
    mainWindow?.minimize();
  });

  ipcMain.handle('window:maximize', () => {
    if (!mainWindow) return;
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  });

  ipcMain.handle('window:close', () => {
    mainWindow?.close();
  });

  ipcMain.handle('engine:check', () => checkEngineHealth());

  ipcMain.handle('media:selectFiles', async () => {
    if (!mainWindow) return [];
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile', 'multiSelections'],
      filters: [
        {
          name: 'Media (Video & Images)',
          extensions: [
            'mp4', 'mov', 'mkv', 'webm', 'avi', 'm4v', 'wmv', 'flv', 'mts', 'ts', '3gp',
            'png', 'jpg', 'jpeg', 'webp', 'avif', 'tif', 'tiff', 'bmp', 'gif',
          ],
        },
        { name: 'All Files', extensions: ['*'] },
      ],
    });
    if (result.canceled) return [];
    return result.filePaths;
  });

  ipcMain.handle('media:probe', async (_event, filePaths: string[]) => {
    try {
      const items: ProbedMedia[] = [];
      const skipped: string[] = [];

      for (const filePath of filePaths) {
        if (!filePath || !existsSync(filePath)) {
          skipped.push(filePath);
          continue;
        }
        try {
          const info = await probeMediaFile(filePath, registerAllowedMediaUrl);
          if (info) {
            items.push(info);
          } else {
            skipped.push(filePath);
          }
        } catch {
          skipped.push(filePath);
        }
      }

      return { ok: true, items, skipped };
    } catch (err) {
      return {
        ok: false,
        items: [],
        skipped: filePaths,
        error: err instanceof Error ? err.message : 'Failed to inspect files',
      };
    }
  });

  ipcMain.handle('job:enqueue', (_event, request: OptimizationRequest) => {
    try {
      enqueueOptimization(request, (progressEvent) => {
        mainWindow?.webContents.send('job:progress', progressEvent);
      });
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to enqueue job',
      };
    }
  });

  ipcMain.handle('job:enqueueClipboardImage', async (_event, req: ClipboardImageRequest) => {
    try {
      const img = clipboard.readImage();
      if (img.isEmpty()) {
        return { ok: false, error: 'NO_IMAGE' };
      }

      const pngBuffer = img.toPNG();
      const now = new Date();
      const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`;
      const fileName = `screenshot-${stamp}.png`;
      const virtualPath = join(req.outputDir, fileName);

      let thumbnailDataUrl: string | null = null;
      try {
        const thumb = await sharp(pngBuffer)
          .resize({ width: 200, height: 140, fit: 'cover' })
          .webp({ quality: 75 })
          .toBuffer();
        thumbnailDataUrl = `data:image/webp;base64,${thumb.toString('base64')}`;
      } catch {
        thumbnailDataUrl = null;
      }

      const fullRequest: OptimizationRequest = {
        id: req.id,
        mode: 'image',
        mediaKind: 'image',
        inputPath: virtualPath,
        fileName,
        inputSize: pngBuffer.length,
        duration: null,
        width: img.getSize().width,
        height: img.getSize().height,
        hasAudio: false,
        thumbnailDataUrl,
        outputMode: 'folder',
        outputDir: req.outputDir,
        image: req.image,
      };

      enqueueOptimization(
        fullRequest,
        (progressEvent) => {
          mainWindow?.webContents.send('job:progress', progressEvent);
        },
        pngBuffer
      );

      return {
        ok: true,
        item: {
          id: req.id,
          fileName,
          inputPath: virtualPath,
          inputSize: pngBuffer.length,
          thumbnailDataUrl,
        },
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to read clipboard image',
      };
    }
  });

  ipcMain.handle('job:cancel', (_event, id: string) => {
    const ok = cancelJob(id);
    if (ok) {
      mainWindow?.webContents.send('job:progress', {
        id,
        status: 'cancelled',
        progress: 0,
        speed: null,
        eta: null,
        stageLabel: null,
      });
    }
    return { ok };
  });

  ipcMain.handle('dialog:selectFolder', async () => {
    if (!mainWindow) return null;
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openDirectory', 'createDirectory'],
    });
    if (result.canceled || result.filePaths.length === 0) return null;
    return result.filePaths[0];
  });

  ipcMain.handle('shell:openFolder', async (_event, dirPath: string) => {
    if (dirPath && existsSync(dirPath)) {
      await shell.openPath(dirPath);
    }
  });

  ipcMain.handle('shell:showInFolder', (_event, filePath: string) => {
    if (filePath && existsSync(filePath)) {
      shell.showItemInFolder(filePath);
    }
  });

  ipcMain.handle('shell:openFile', async (_event, filePath: string) => {
    if (filePath && existsSync(filePath)) {
      await shell.openPath(filePath);
    }
  });

  ipcMain.handle('clipboard:copyImage', async (_event, filePath: string) => {
    if (!filePath || !existsSync(filePath)) return { ok: false };
    try {
      // Convert WebP/AVIF to PNG buffer via sharp so Electron nativeImage handles all formats reliably
      const pngBuffer = await sharp(filePath).png().toBuffer();
      const image = nativeImage.createFromBuffer(pngBuffer);
      if (image.isEmpty()) return { ok: false };
      clipboard.writeImage(image);
      return { ok: true };
    } catch {
      return { ok: false };
    }
  });

  ipcMain.handle('settings:get', () => loadSettings());

  ipcMain.handle('settings:update', (_event, patch: Partial<AppSettings>) => saveSettings(patch));
}

app.whenReady().then(() => {
  registerMediaProtocol();
  registerIpcHandlers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('before-quit', () => {
  cancelAllJobs();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
