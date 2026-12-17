import type { MediaKind } from '../types/squeeze';

export const VIDEO_EXTENSIONS = new Set([
  '.mp4',
  '.mov',
  '.mkv',
  '.webm',
  '.avi',
  '.m4v',
  '.wmv',
  '.flv',
  '.mts',
  '.ts',
  '.3gp',
]);

export const IMAGE_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.avif',
  '.tif',
  '.tiff',
  '.bmp',
  '.gif',
]);

export function getExtensionLower(filePath: string): string {
  const normalized = filePath.replace(/\\/g, '/');
  const lastSegment = normalized.slice(normalized.lastIndexOf('/') + 1);
  const dot = lastSegment.lastIndexOf('.');
  return dot >= 0 ? lastSegment.slice(dot).toLowerCase() : '';
}

export function classifyFileKind(filePath: string): MediaKind | null {
  const ext = getExtensionLower(filePath);
  if (VIDEO_EXTENSIONS.has(ext)) return 'video';
  if (IMAGE_EXTENSIONS.has(ext)) return 'image';
  return null;
}

export function formatDuration(seconds: number | null, showTenths = false): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return '';
  const totalSec = Math.floor(seconds);
  const tenths = Math.floor((seconds - totalSec) * 10);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  const base = h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
  return showTenths ? `${base}.${tenths}` : base;
}

export function formatFileSize(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes) || bytes <= 0) return '';
  const units = ['B', 'KB', 'MB', 'GB'];
  let val = bytes;
  let idx = 0;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  return `${val.toFixed(idx >= 2 ? 1 : 0)} ${units[idx]}`;
}

export function computeSavingsPercent(inputBytes: number, outputBytes: number): number | null {
  if (!Number.isFinite(inputBytes) || inputBytes <= 0 || !Number.isFinite(outputBytes) || outputBytes <= 0) {
    return null;
  }
  return Math.round(((inputBytes - outputBytes) / inputBytes) * 100);
}

export function shortenPath(fullPath: string): string {
  if (!fullPath) return '';
  const normalized = fullPath.replace(/\\/g, '/');
  const parts = normalized.split('/').filter(Boolean);
  if (parts.length <= 2) return fullPath;
  return `…/${parts.slice(-2).join('/')}`;
}
