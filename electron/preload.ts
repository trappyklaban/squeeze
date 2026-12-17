import { contextBridge, ipcRenderer, webUtils } from 'electron';
import type {
  AppSettings,
  ClipboardImageRequest,
  JobProgressEvent,
  OptimizationRequest,
  SqueezeAPI,
} from '../src/types/squeeze';

const squeezeApi: SqueezeAPI = {
  windowMinimize: () => ipcRenderer.invoke('window:minimize'),
  windowMaximize: () => ipcRenderer.invoke('window:maximize'),
  windowClose: () => ipcRenderer.invoke('window:close'),

  getPathForFile: (file: File) => webUtils.getPathForFile(file),
  checkEngine: () => ipcRenderer.invoke('engine:check'),
  probeFiles: (filePaths: string[]) => ipcRenderer.invoke('media:probe', filePaths),
  selectFiles: () => ipcRenderer.invoke('media:selectFiles'),

  enqueueJob: (request: OptimizationRequest) => ipcRenderer.invoke('job:enqueue', request),
  enqueueClipboardImage: (request: ClipboardImageRequest) =>
    ipcRenderer.invoke('job:enqueueClipboardImage', request),
  cancelJob: (id: string) => ipcRenderer.invoke('job:cancel', id),
  onJobProgress: (cb: (event: JobProgressEvent) => void) => {
    const listener = (_e: Electron.IpcRendererEvent, data: JobProgressEvent) => cb(data);
    ipcRenderer.on('job:progress', listener);
    return () => ipcRenderer.removeListener('job:progress', listener);
  },

  selectFolder: () => ipcRenderer.invoke('dialog:selectFolder'),
  openFolder: (dirPath: string) => ipcRenderer.invoke('shell:openFolder', dirPath),
  showInFolder: (filePath: string) => ipcRenderer.invoke('shell:showInFolder', filePath),
  openFile: (filePath: string) => ipcRenderer.invoke('shell:openFile', filePath),
  copyImageToClipboard: (filePath: string) => ipcRenderer.invoke('clipboard:copyImage', filePath),

  getSettings: () => ipcRenderer.invoke('settings:get'),
  updateSettings: (patch: Partial<AppSettings>) => ipcRenderer.invoke('settings:update', patch),
};

contextBridge.exposeInMainWorld('squeeze', squeezeApi);
