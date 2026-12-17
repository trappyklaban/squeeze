import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, statSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { OptimizationRequest } from '../../src/types/squeeze';
import { formatDuration } from '../../src/utils/format';
import { getFfmpegPath } from './binaries';
import { calculateDiscordEncodingPlan } from './bitrate';

export interface VideoProgressUpdate {
  progress: number;
  stageLabel?: string | null;
  speed?: string | null;
  eta?: string | null;
}

export interface VideoJobHandle {
  cancel: () => void;
}

export interface RunVideoOptions {
  request: OptimizationRequest;
  outputPath: string;
  onProgress: (update: VideoProgressUpdate) => void;
  onRegisterHandle: (handle: VideoJobHandle) => void;
}

const NULL_OUTPUT = process.platform === 'win32' ? 'NUL' : '/dev/null';

function cleanupFiles(paths: string[]): void {
  for (const p of paths) {
    try {
      if (existsSync(p)) unlinkSync(p);
    } catch {
      // ignore cleanup errors
    }
  }
}

function getTrimBounds(req: OptimizationRequest): { start: number | null; duration: number | null; effectiveDuration: number } {
  const total = req.duration && req.duration > 0 ? req.duration : null;
  const hasStart = typeof req.trimStart === 'number' && Number.isFinite(req.trimStart) && req.trimStart > 0.05;
  const hasEnd =
    typeof req.trimEnd === 'number' &&
    Number.isFinite(req.trimEnd) &&
    total !== null &&
    req.trimEnd < total - 0.05;

  const start = hasStart ? Math.max(0, req.trimStart!) : null;
  const end = hasEnd ? Math.max((start ?? 0) + 0.2, req.trimEnd!) : total;

  if (start !== null || hasEnd) {
    const dur = end !== null ? Math.max(0.2, end - (start ?? 0)) : null;
    return {
      start: start ?? 0,
      duration: dur,
      effectiveDuration: dur ?? total ?? 10,
    };
  }

  return {
    start: null,
    duration: null,
    effectiveDuration: total ?? 10,
  };
}

interface SpawnFfmpegParams {
  ffmpegPath: string;
  args: string[];
  expectedDurationSec: number;
  progressStart: number;
  progressSpan: number;
  stageLabel: string | null;
  onProgress: (update: VideoProgressUpdate) => void;
  onChild: (child: ChildProcess) => void;
  isCancelled: () => boolean;
}

function spawnFfmpegWithProgress(params: SpawnFfmpegParams): Promise<void> {
  return new Promise((resolve, reject) => {
    if (params.isCancelled()) {
      reject(new Error('CANCELLED'));
      return;
    }

    const child = spawn(params.ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-y', '-progress', 'pipe:1', '-nostats', ...params.args], {
      windowsHide: true,
    });
    params.onChild(child);

    let stderrBuf = '';
    let stdoutRemainder = '';
    let latestSpeed: string | null = null;

    child.stderr?.on('data', (chunk: Buffer) => {
      stderrBuf += chunk.toString('utf-8');
      if (stderrBuf.length > 8000) {
        stderrBuf = stderrBuf.slice(-4000);
      }
    });

    child.stdout?.on('data', (chunk: Buffer) => {
      stdoutRemainder += chunk.toString('utf-8');
      const lines = stdoutRemainder.split(/\r?\n/);
      stdoutRemainder = lines.pop() ?? '';

      for (const line of lines) {
        const eq = line.indexOf('=');
        if (eq === -1) continue;
        const key = line.slice(0, eq).trim();
        const val = line.slice(eq + 1).trim();

        if (key === 'speed' && val && val !== 'N/A') {
          latestSpeed = val;
        } else if (key === 'out_time_us' || key === 'out_time_ms') {
          const micro = Number(val);
          if (Number.isFinite(micro) && micro >= 0 && params.expectedDurationSec > 0) {
            const currentSec = micro / 1_000_000;
            const ratio = Math.max(0, Math.min(1, currentSec / params.expectedDurationSec));
            const progress = Math.min(99, Math.round(params.progressStart + ratio * params.progressSpan));

            let eta: string | null = null;
            if (latestSpeed) {
              const speedNum = Number.parseFloat(latestSpeed.replace('x', ''));
              if (Number.isFinite(speedNum) && speedNum > 0.05) {
                const remaining = Math.max(0, (params.expectedDurationSec - currentSec) / speedNum);
                eta = formatDuration(remaining);
              }
            }

            params.onProgress({
              progress,
              stageLabel: params.stageLabel,
              speed: latestSpeed,
              eta,
            });
          }
        }
      }
    });

    child.on('error', (err) => {
      reject(err);
    });

    child.on('close', (code) => {
      if (params.isCancelled()) {
        reject(new Error('CANCELLED'));
        return;
      }
      if (code === 0) {
        resolve();
      } else {
        const cleanedErr = stderrBuf.trim().split(/\r?\n/).slice(-3).join(' | ');
        reject(new Error(cleanedErr || `ffmpeg exited with code ${code}`));
      }
    });
  });
}

function buildScaleFilter(maxHeight: number | null): string {
  if (maxHeight) {
    // Ensure width & height are always divisible by 2 for yuv420p/libx264
    return `scale='trunc(oh*a/2)*2':'min(trunc(ih/2)*2,${maxHeight})':flags=lanczos`;
  }
  return 'scale=trunc(iw/2)*2:trunc(ih/2)*2';
}

export async function processVideo(options: RunVideoOptions): Promise<{ outputPath: string; outputSize: number }> {
  const { request, outputPath, onProgress, onRegisterHandle } = options;
  const ffmpegPath = getFfmpegPath();
  if (!ffmpegPath) {
    throw new Error('ffmpeg binary not available');
  }

  let cancelled = false;
  let activeChild: ChildProcess | null = null;
  const passLogPrefix = join(tmpdir(), `squeeze-pass-${request.id}`);
  const passLogFiles = [
    `${passLogPrefix}-0.log`,
    `${passLogPrefix}-0.log.mbtree`,
    `${passLogPrefix}-0.log.temp`,
    `${passLogPrefix}-0.log.mbtree.temp`,
  ];

  onRegisterHandle({
    cancel: () => {
      cancelled = true;
      if (activeChild && !activeChild.killed) {
        try {
          activeChild.kill('SIGTERM');
        } catch {
          // ignore
        }
      }
    },
  });

  const trim = getTrimBounds(request);
  const inputTrimArgs: string[] = [];
  if (trim.start !== null) {
    inputTrimArgs.push('-ss', trim.start.toFixed(3));
  }
  const outputTrimArgs: string[] = [];
  if (trim.duration !== null) {
    outputTrimArgs.push('-t', trim.duration.toFixed(3));
  }

  const runDiscordCompression = async (
    targetMB: number,
    resolutionCap: 'auto' | '1080' | '720' | '480',
    muteAudio: boolean
  ): Promise<{ outputPath: string; outputSize: number }> => {
    const plan = calculateDiscordEncodingPlan({
      targetMB,
      durationSec: trim.effectiveDuration,
      sourceSizeBytes: request.inputSize,
      sourceHeight: request.height,
      hasAudio: request.hasAudio,
      muteAudio,
      resolutionCap,
    });

    const vf = buildScaleFilter(plan.maxHeight);
    const audioArgs =
      plan.audioBitrateKbps > 0
        ? ['-c:a', 'aac', '-b:a', `${plan.audioBitrateKbps}k`, '-ac', '2']
        : ['-an'];

    if (plan.useCrfCap) {
      // Source is already under limit or super short: 1-pass capped CRF prevents bloating while staying crisp
      const args = [
        ...inputTrimArgs,
        '-i',
        request.inputPath,
        ...outputTrimArgs,
        '-vf',
        vf,
        '-c:v',
        'libx264',
        '-preset',
        'medium',
        '-crf',
        '23',
        '-maxrate',
        `${plan.videoBitrateKbps}k`,
        '-bufsize',
        `${plan.videoBitrateKbps * 2}k`,
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        ...audioArgs,
        outputPath,
      ];

      await spawnFfmpegWithProgress({
        ffmpegPath,
        args,
        expectedDurationSec: trim.effectiveDuration,
        progressStart: 2,
        progressSpan: 95,
        stageLabel: 'MP4',
        onProgress,
        onChild: (c) => {
          activeChild = c;
        },
        isCancelled: () => cancelled,
      });
    } else {
      // Accurate 2-pass encoding to land reliably under the Discord limit
      const pass1Args = [
        ...inputTrimArgs,
        '-i',
        request.inputPath,
        ...outputTrimArgs,
        '-vf',
        vf,
        '-c:v',
        'libx264',
        '-preset',
        'medium',
        '-b:v',
        `${plan.videoBitrateKbps}k`,
        '-pix_fmt',
        'yuv420p',
        '-pass',
        '1',
        '-passlogfile',
        passLogPrefix,
        '-an',
        '-f',
        'mp4',
        NULL_OUTPUT,
      ];

      await spawnFfmpegWithProgress({
        ffmpegPath,
        args: pass1Args,
        expectedDurationSec: trim.effectiveDuration,
        progressStart: 1,
        progressSpan: 44,
        stageLabel: 'Pass 1/2',
        onProgress,
        onChild: (c) => {
          activeChild = c;
        },
        isCancelled: () => cancelled,
      });

      const pass2Args = [
        ...inputTrimArgs,
        '-i',
        request.inputPath,
        ...outputTrimArgs,
        '-vf',
        vf,
        '-c:v',
        'libx264',
        '-preset',
        'medium',
        '-b:v',
        `${plan.videoBitrateKbps}k`,
        '-maxrate',
        `${Math.round(plan.videoBitrateKbps * 1.15)}k`,
        '-bufsize',
        `${Math.round(plan.videoBitrateKbps * 2)}k`,
        '-pix_fmt',
        'yuv420p',
        '-pass',
        '2',
        '-passlogfile',
        passLogPrefix,
        '-movflags',
        '+faststart',
        ...audioArgs,
        outputPath,
      ];

      await spawnFfmpegWithProgress({
        ffmpegPath,
        args: pass2Args,
        expectedDurationSec: trim.effectiveDuration,
        progressStart: 45,
        progressSpan: 52,
        stageLabel: 'Pass 2/2',
        onProgress,
        onChild: (c) => {
          activeChild = c;
        },
        isCancelled: () => cancelled,
      });
    }

    let finalSize = statSync(outputPath).size;
    const hardLimitBytes = targetMB * 1024 * 1024;

    // Rare safety fallback: if muxing pushed size slightly over the hard Discord limit, tighten once
    if (finalSize > hardLimitBytes && !cancelled) {
      const correctionFactor = (hardLimitBytes * 0.92) / finalSize;
      const tightenedBitrate = Math.max(80, Math.floor(plan.videoBitrateKbps * correctionFactor));
      const fallbackArgs = [
        ...inputTrimArgs,
        '-i',
        request.inputPath,
        ...outputTrimArgs,
        '-vf',
        vf,
        '-c:v',
        'libx264',
        '-preset',
        'fast',
        '-b:v',
        `${tightenedBitrate}k`,
        '-maxrate',
        `${tightenedBitrate}k`,
        '-bufsize',
        `${tightenedBitrate}k`,
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        ...audioArgs,
        outputPath,
      ];

      await spawnFfmpegWithProgress({
        ffmpegPath,
        args: fallbackArgs,
        expectedDurationSec: trim.effectiveDuration,
        progressStart: 90,
        progressSpan: 9,
        stageLabel: 'Adjusting size',
        onProgress,
        onChild: (c) => {
          activeChild = c;
        },
        isCancelled: () => cancelled,
      });
      finalSize = statSync(outputPath).size;
    }

    return { outputPath, outputSize: finalSize };
  };

  try {
    if (request.mode === 'discord') {
      const cfg = request.discord ?? { targetMB: 10, resolutionCap: 'auto', muteAudio: false };
      return await runDiscordCompression(cfg.targetMB, cfg.resolutionCap, cfg.muteAudio);
    }

    if (request.mode === 'trim') {
      const cfg = request.trim ?? { method: 'copy', applyDiscordLimit: false, limitMB: 10, muteAudio: false };
      if (cfg.method === 'reencode' && cfg.applyDiscordLimit) {
        return await runDiscordCompression(cfg.limitMB, 'auto', cfg.muteAudio);
      }

      if (cfg.method === 'copy') {
        const args = [
          ...inputTrimArgs,
          '-i',
          request.inputPath,
          ...outputTrimArgs,
          '-c:v',
          'copy',
          ...(cfg.muteAudio ? ['-an'] : ['-c:a', 'copy']),
          '-avoid_negative_ts',
          'make_zero',
          '-movflags',
          '+faststart',
          outputPath,
        ];

        await spawnFfmpegWithProgress({
          ffmpegPath,
          args,
          expectedDurationSec: trim.effectiveDuration,
          progressStart: 5,
          progressSpan: 92,
          stageLabel: 'Copy',
          onProgress,
          onChild: (c) => {
            activeChild = c;
          },
          isCancelled: () => cancelled,
        });
      } else {
        const args = [
          ...inputTrimArgs,
          '-i',
          request.inputPath,
          ...outputTrimArgs,
          '-vf',
          buildScaleFilter(null),
          '-c:v',
          'libx264',
          '-preset',
          'medium',
          '-crf',
          '21',
          '-pix_fmt',
          'yuv420p',
          ...(cfg.muteAudio || !request.hasAudio ? ['-an'] : ['-c:a', 'aac', '-b:a', '128k']),
          '-movflags',
          '+faststart',
          outputPath,
        ];

        await spawnFfmpegWithProgress({
          ffmpegPath,
          args,
          expectedDurationSec: trim.effectiveDuration,
          progressStart: 5,
          progressSpan: 92,
          stageLabel: 'MP4',
          onProgress,
          onChild: (c) => {
            activeChild = c;
          },
          isCancelled: () => cancelled,
        });
      }

      return { outputPath, outputSize: statSync(outputPath).size };
    }

    if (request.mode === 'gif') {
      const cfg = request.gif ?? { fps: 15, width: 480 };
      const scaleExpr = cfg.width > 0 ? `scale='min(iw,${cfg.width})':-1:flags=lanczos` : 'scale=iw:ih:flags=lanczos';
      const filterComplex = `fps=${cfg.fps},${scaleExpr},split[s0][s1];[s0]palettegen=stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=5`;

      const args = [
        ...inputTrimArgs,
        '-i',
        request.inputPath,
        ...outputTrimArgs,
        '-filter_complex',
        filterComplex,
        '-loop',
        '0',
        outputPath,
      ];

      await spawnFfmpegWithProgress({
        ffmpegPath,
        args,
        expectedDurationSec: trim.effectiveDuration,
        progressStart: 5,
        progressSpan: 92,
        stageLabel: 'GIF',
        onProgress,
        onChild: (c) => {
          activeChild = c;
        },
        isCancelled: () => cancelled,
      });

      return { outputPath, outputSize: statSync(outputPath).size };
    }

    throw new Error(`Unsupported video mode: ${request.mode}`);
  } catch (err) {
    if (cancelled) {
      cleanupFiles([outputPath]);
      throw new Error('CANCELLED');
    }
    throw err;
  } finally {
    cleanupFiles(passLogFiles);
  }
}
