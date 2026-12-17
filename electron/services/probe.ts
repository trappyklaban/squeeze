import { execFile } from 'node:child_process';
import { statSync } from 'node:fs';
import { basename } from 'node:path';
import sharp from 'sharp';
import type { ProbedMedia } from '../../src/types/squeeze';
import { classifyFileKind } from '../../src/utils/format';
import { getFfmpegPath } from './binaries';

export interface ParsedVideoProbe {
  duration: number | null;
  width: number | null;
  height: number | null;
  fps: number | null;
  hasAudio: boolean;
  codec: string | null;
}

export function parseFfmpegProbeOutput(stderr: string): ParsedVideoProbe {
  let duration: number | null = null;
  let width: number | null = null;
  let height: number | null = null;
  let fps: number | null = null;
  let codec: string | null = null;
  let hasAudio = false;

  const durMatch = stderr.match(/Duration:\s*(\d{2}):(\d{2}):(\d{2}(?:\.\d+)?)/);
  if (durMatch) {
    const h = Number(durMatch[1]);
    const m = Number(durMatch[2]);
    const s = Number(durMatch[3]);
    if (Number.isFinite(h) && Number.isFinite(m) && Number.isFinite(s)) {
      duration = h * 3600 + m * 60 + s;
    }
  }

  const lines = stderr.split(/\r?\n/);
  for (const line of lines) {
    if (line.includes('Stream #') && line.includes('Video:')) {
      const codecMatch = line.match(/Video:\s*([a-zA-Z0-9_]+)/);
      if (codecMatch) codec = codecMatch[1];

      // Match resolution like ", 1920x1080" (avoiding SAR/DAR ratios)
      const resMatch = line.match(/,\s*(\d{2,5})x(\d{2,5})(?:\s|,|\[|$)/);
      if (resMatch) {
        width = Number(resMatch[1]);
        height = Number(resMatch[2]);
      }

      const fpsMatch = line.match(/(\d+(?:\.\d+)?)\s*(?:fps|tbr)/);
      if (fpsMatch) {
        fps = Math.round(Number(fpsMatch[1]) * 100) / 100;
      }
    }

    if (line.includes('Stream #') && line.includes('Audio:')) {
      hasAudio = true;
    }
  }

  return { duration, width, height, fps, hasAudio, codec };
}

function runFfmpegProbe(ffmpegPath: string, filePath: string): Promise<string> {
  return new Promise((resolve) => {
    execFile(
      ffmpegPath,
      ['-hide_banner', '-i', filePath],
      { maxBuffer: 4 * 1024 * 1024, windowsHide: true },
      (_err, _stdout, stderr) => {
        // ffmpeg exits non-zero when called with -i and no output; stderr holds stream metadata
        resolve(stderr || '');
      }
    );
  });
}

function extractVideoThumbnail(ffmpegPath: string, filePath: string, seekSec: number): Promise<string | null> {
  return new Promise((resolve) => {
    execFile(
      ffmpegPath,
      [
        '-hide_banner',
        '-loglevel',
        'error',
        '-ss',
        String(Math.max(0, seekSec)),
        '-i',
        filePath,
        '-frames:v',
        '1',
        '-vf',
        'scale=240:-2:flags=lanczos',
        '-f',
        'image2pipe',
        '-vcodec',
        'mjpeg',
        '-q:v',
        '5',
        'pipe:1',
      ],
      { encoding: 'buffer', maxBuffer: 4 * 1024 * 1024, windowsHide: true },
      async (err, stdout) => {
        if (err || !stdout || stdout.length === 0) {
          resolve(null);
          return;
        }
        try {
          const webp = await sharp(stdout).webp({ quality: 75 }).toBuffer();
          resolve(`data:image/webp;base64,${webp.toString('base64')}`);
        } catch {
          resolve(`data:image/jpeg;base64,${stdout.toString('base64')}`);
        }
      }
    );
  });
}

export async function probeMediaFile(
  filePath: string,
  buildPreviewUrl?: (filePath: string) => string
): Promise<ProbedMedia | null> {
  const kind = classifyFileKind(filePath);
  if (!kind) return null;

  const stat = statSync(filePath);
  const fileName = basename(filePath);
  const previewUrl = buildPreviewUrl ? buildPreviewUrl(filePath) : null;

  if (kind === 'image') {
    const instance = sharp(filePath, { failOn: 'none' });
    const meta = await instance.metadata();

    let thumbnailDataUrl: string | null = null;
    try {
      const thumbBuf = await sharp(filePath, { failOn: 'none' })
        .rotate()
        .resize({ width: 200, height: 140, fit: 'cover' })
        .webp({ quality: 75 })
        .toBuffer();
      thumbnailDataUrl = `data:image/webp;base64,${thumbBuf.toString('base64')}`;
    } catch {
      thumbnailDataUrl = null;
    }

    return {
      filePath,
      fileName,
      kind: 'image',
      fileSize: stat.size,
      width: meta.width ?? null,
      height: meta.height ?? null,
      duration: null,
      fps: null,
      hasAudio: false,
      codec: meta.format ?? null,
      format: meta.format ?? null,
      thumbnailDataUrl,
      previewUrl,
    };
  }

  const ffmpegPath = getFfmpegPath();
  if (!ffmpegPath) {
    throw new Error('ffmpeg binary not available');
  }

  const stderr = await runFfmpegProbe(ffmpegPath, filePath);
  const parsed = parseFfmpegProbeOutput(stderr);
  const seekSec = parsed.duration ? Math.min(1.5, parsed.duration * 0.1) : 0;
  const thumbnailDataUrl = await extractVideoThumbnail(ffmpegPath, filePath, seekSec);

  return {
    filePath,
    fileName,
    kind: 'video',
    fileSize: stat.size,
    width: parsed.width,
    height: parsed.height,
    duration: parsed.duration,
    fps: parsed.fps,
    hasAudio: parsed.hasAudio,
    codec: parsed.codec,
    format: 'video',
    thumbnailDataUrl,
    previewUrl,
  };
}
