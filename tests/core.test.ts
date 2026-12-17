import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { calculateDiscordEncodingPlan } from '../electron/services/bitrate';
import { resolveOutputPath } from '../electron/services/outputPath';
import { parseFfmpegProbeOutput } from '../electron/services/probe';
import { classifyFileKind, computeSavingsPercent, formatDuration } from '../src/utils/format';

describe('calculateDiscordEncodingPlan', () => {
  it('calculates safe bitrate under 10 MB for a 60s 1080p clip', () => {
    const plan = calculateDiscordEncodingPlan({
      targetMB: 10,
      durationSec: 60,
      sourceSizeBytes: 85 * 1024 * 1024,
      sourceHeight: 1080,
      hasAudio: true,
      muteAudio: false,
      resolutionCap: 'auto',
    });

    assert.equal(plan.useCrfCap, false);
    assert.ok(plan.audioBitrateKbps >= 64 && plan.audioBitrateKbps <= 128);
    // Total video + audio kbps * 60s / 8 should stay safely under 10 MB
    const estimatedBytes = ((plan.videoBitrateKbps + plan.audioBitrateKbps) * 1000 * 60) / 8;
    assert.ok(estimatedBytes < 10 * 1024 * 1024, `Expected ${estimatedBytes} < 10MB`);
    assert.equal(plan.maxHeight, 720);
  });

  it('auto-downscales very long clips under 8 MB and lowers audio bitrate', () => {
    const plan = calculateDiscordEncodingPlan({
      targetMB: 8,
      durationSec: 300,
      sourceSizeBytes: 250 * 1024 * 1024,
      sourceHeight: 1080,
      hasAudio: true,
      muteAudio: false,
      resolutionCap: 'auto',
    });

    assert.equal(plan.audioBitrateKbps, 48);
    assert.equal(plan.maxHeight, 360);
    assert.ok(plan.videoBitrateKbps >= 80);
  });

  it('allocates zero audio bitrate when muted', () => {
    const plan = calculateDiscordEncodingPlan({
      targetMB: 25,
      durationSec: 45,
      sourceSizeBytes: 120 * 1024 * 1024,
      sourceHeight: 1080,
      hasAudio: true,
      muteAudio: true,
      resolutionCap: '1080',
    });

    assert.equal(plan.audioBitrateKbps, 0);
    assert.equal(plan.maxHeight, null); // already 1080p
  });

  it('uses CRF cap instead of inflating an already-small clip', () => {
    const plan = calculateDiscordEncodingPlan({
      targetMB: 25,
      durationSec: 20,
      sourceSizeBytes: 4 * 1024 * 1024,
      sourceHeight: 1080,
      hasAudio: true,
      muteAudio: false,
      resolutionCap: 'auto',
    });

    assert.equal(plan.useCrfCap, true);
  });
});

describe('resolveOutputPath', () => {
  it('saves alongside source with Discord suffix and avoids collisions', () => {
    const existing = new Set(['C:\\Clips\\game_10mb.mp4', 'C:\\Clips\\game_10mb_2.mp4']);
    const result = resolveOutputPath({
      inputPath: 'C:\\Clips\\game.mp4',
      mode: 'discord',
      outputMode: 'source',
      outputDir: 'C:\\Downloads\\Squeeze',
      targetMB: 10,
      existsFn: (p) => existing.has(p),
    });

    assert.match(result, /game_10mb_3\.mp4$/);
  });

  it('adds _opt suffix when image format matches source extension', () => {
    const result = resolveOutputPath({
      inputPath: 'C:\\Shots\\screen.webp',
      mode: 'image',
      outputMode: 'source',
      outputDir: 'C:\\Downloads\\Squeeze',
      imageFormat: 'webp',
      existsFn: () => false,
    });

    assert.match(result, /screen_opt\.webp$/);
  });

  it('uses custom outputDir when outputMode is folder', () => {
    const result = resolveOutputPath({
      inputPath: 'C:\\Shots\\screen.png',
      mode: 'image',
      outputMode: 'folder',
      outputDir: 'C:\\Out',
      imageFormat: 'avif',
      existsFn: () => false,
    });

    assert.ok(result.startsWith('C:\\Out'));
    assert.match(result, /screen\.avif$/);
  });
});

describe('parseFfmpegProbeOutput', () => {
  it('parses duration, dimensions, fps, codec, and audio presence', () => {
    const sample = `
Input #0, mov,mp4,m4a,3gp,3g2,mj2, from 'demo.mp4':
  Duration: 00:01:23.45, start: 0.000000, bitrate: 12450 kb/s
  Stream #0:0[0x1](und): Video: h264 (High) (avc1 / 0x31637661), yuv420p(progressive), 1920x1080 [SAR 1:1 DAR 16:9], 12300 kb/s, 60 fps, 60 tbr, 15360 tbn (default)
  Stream #0:1[0x2](und): Audio: aac (LC) (mp4a / 0x6134706D), 48000 Hz, stereo, fltp, 128 kb/s (default)
`;
    const parsed = parseFfmpegProbeOutput(sample);
    assert.equal(parsed.duration, 83.45);
    assert.equal(parsed.width, 1920);
    assert.equal(parsed.height, 1080);
    assert.equal(parsed.fps, 60);
    assert.equal(parsed.codec, 'h264');
    assert.equal(parsed.hasAudio, true);
  });
});

describe('format helpers', () => {
  it('classifies video and image extensions properly', () => {
    assert.equal(classifyFileKind('C:/a/clip.MOV'), 'video');
    assert.equal(classifyFileKind('C:/a/shot.PNG'), 'image');
    assert.equal(classifyFileKind('C:/a/readme.txt'), null);
  });

  it('formats duration and savings percent', () => {
    assert.equal(formatDuration(83.4, true), '1:23.4');
    assert.equal(computeSavingsPercent(1000, 250), 75);
  });
});
