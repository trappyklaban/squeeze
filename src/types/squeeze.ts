export type Language = 'cs' | 'en';
export type Theme = 'light' | 'dark';
export type AppMode = 'discord' | 'image' | 'trim' | 'gif';
export type MediaKind = 'video' | 'image';
export type OutputMode = 'source' | 'folder';

export type DiscordPresetMB = 8 | 10 | 25 | 'custom';
export type VideoResolutionCap = 'auto' | '1080' | '720' | '480';
export type ImageFormat = 'webp' | 'avif' | 'png' | 'jpeg';
export type ImageMaxWidth = 0 | 1920 | 1280 | 800;
export type TrimMethod = 'copy' | 'reencode';
export type GifFps = 10 | 15 | 20 | 24;
export type GifWidth = 320 | 480 | 640 | 0;

export interface DiscordSettings {
  presetMB: DiscordPresetMB;
  customMB: number;
  resolutionCap: VideoResolutionCap;
  muteAudio: boolean;
}

export interface ImageSettings {
  format: ImageFormat;
  quality: number;
  maxWidth: ImageMaxWidth;
  stripMetadata: boolean;
}

export interface TrimSettings {
  method: TrimMethod;
  applyDiscordLimit: boolean;
  limitMB: number;
  muteAudio: boolean;
}

export interface GifSettings {
  fps: GifFps;
  width: GifWidth;
}

export interface ProbedMedia {
  filePath: string;
  fileName: string;
  kind: MediaKind;
  fileSize: number;
  width: number | null;
  height: number | null;
  duration: number | null;
  fps: number | null;
  hasAudio: boolean;
  codec: string | null;
  format: string | null;
  thumbnailDataUrl: string | null;
  previewUrl: string | null;
}

export interface OptimizationRequest {
  id: string;
  mode: AppMode;
  mediaKind: MediaKind;
  inputPath: string;
  fileName: string;
  inputSize: number;
  duration: number | null;
  width: number | null;
  height: number | null;
  hasAudio: boolean;
  thumbnailDataUrl: string | null;
  outputMode: OutputMode;
  outputDir: string;
  trimStart?: number;
  trimEnd?: number;
  discord?: {
    targetMB: number;
    resolutionCap: VideoResolutionCap;
    muteAudio: boolean;
  };
  image?: ImageSettings;
  trim?: TrimSettings;
  gif?: GifSettings;
}

export interface ClipboardImageRequest {
  id: string;
  outputDir: string;
  image: ImageSettings;
}

export type JobStatus =
  | 'queued'
  | 'processing'
  | 'completed'
  | 'cancelled'
  | 'error';

export interface JobItem {
  id: string;
  mode: AppMode;
  mediaKind: MediaKind;
  fileName: string;
  inputPath: string;
  thumbnailDataUrl: string | null;
  presetLabel: string;
  status: JobStatus;
  progress: number;
  stageLabel: string | null;
  speed: string | null;
  eta: string | null;
  inputSize: number;
  outputSize: number | null;
  savingsPercent: number | null;
  outputPath: string | null;
  error: string | null;
  createdAt: number;
  request: OptimizationRequest;
}

export interface JobProgressEvent {
  id: string;
  status: JobStatus;
  progress: number;
  stageLabel?: string | null;
  speed?: string | null;
  eta?: string | null;
  outputPath?: string | null;
  outputSize?: number | null;
  savingsPercent?: number | null;
  error?: string | null;
}

export interface EngineInfo {
  ready: boolean;
  ffmpegAvailable: boolean;
  sharpAvailable: boolean;
  error?: string;
}

export interface AppSettings {
  language: Language;
  theme: Theme;
  outputMode: OutputMode;
  outputDir: string;
  autoProcessOnDrop: boolean;
  discord: DiscordSettings;
  image: ImageSettings;
  trim: TrimSettings;
  gif: GifSettings;
  history: JobItem[];
}

export interface SqueezeAPI {
  windowMinimize: () => Promise<void>;
  windowMaximize: () => Promise<void>;
  windowClose: () => Promise<void>;

  getPathForFile: (file: File) => string;
  checkEngine: () => Promise<EngineInfo>;
  probeFiles: (filePaths: string[]) => Promise<{ ok: boolean; items: ProbedMedia[]; skipped: string[]; error?: string }>;
  selectFiles: () => Promise<string[]>;

  enqueueJob: (request: OptimizationRequest) => Promise<{ ok: boolean; error?: string }>;
  enqueueClipboardImage: (request: ClipboardImageRequest) => Promise<{
    ok: boolean;
    item?: {
      id: string;
      fileName: string;
      inputPath: string;
      inputSize: number;
      thumbnailDataUrl: string | null;
    };
    error?: string;
  }>;
  cancelJob: (id: string) => Promise<{ ok: boolean }>;
  onJobProgress: (cb: (event: JobProgressEvent) => void) => () => void;

  selectFolder: () => Promise<string | null>;
  openFolder: (dirPath: string) => Promise<void>;
  showInFolder: (filePath: string) => Promise<void>;
  openFile: (filePath: string) => Promise<void>;
  copyImageToClipboard: (filePath: string) => Promise<{ ok: boolean }>;

  getSettings: () => Promise<AppSettings>;
  updateSettings: (patch: Partial<AppSettings>) => Promise<AppSettings>;
}

declare global {
  interface Window {
    squeeze: SqueezeAPI;
  }
}
