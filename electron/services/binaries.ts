import { existsSync } from 'node:fs';
import ffmpegStatic from 'ffmpeg-static';
import sharp from 'sharp';
import type { EngineInfo } from '../../src/types/squeeze';

export function getFfmpegPath(): string | null {
  if (!ffmpegStatic) return null;
  const resolved = ffmpegStatic.replace('app.asar', 'app.asar.unpacked');
  if (existsSync(resolved)) return resolved;
  if (existsSync(ffmpegStatic)) return ffmpegStatic;
  return null;
}

export function checkEngineHealth(): EngineInfo {
  const ffmpegPath = getFfmpegPath();
  const ffmpegAvailable = Boolean(ffmpegPath);
  const sharpAvailable = typeof sharp === 'function';

  if (!ffmpegAvailable || !sharpAvailable) {
    return {
      ready: false,
      ffmpegAvailable,
      sharpAvailable,
      error: !ffmpegAvailable
        ? 'ffmpeg binary was not found in ffmpeg-static'
        : 'sharp module is unavailable',
    };
  }

  return {
    ready: true,
    ffmpegAvailable: true,
    sharpAvailable: true,
  };
}
