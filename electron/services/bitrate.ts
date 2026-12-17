import type { VideoResolutionCap } from '../../src/types/squeeze';

export interface DiscordEncodingPlan {
  targetBytes: number;
  videoBitrateKbps: number;
  audioBitrateKbps: number;
  maxHeight: number | null;
  useCrfCap: boolean;
}

/**
 * 94% ceiling leaves headroom for MP4 muxing overhead, audio framing,
 * and minor 2-pass ratecontrol variance so outputs stay strictly under the Discord limit.
 */
const SAFE_FILL_RATIO = 0.94;

export function calculateDiscordEncodingPlan(params: {
  targetMB: number;
  durationSec: number;
  sourceSizeBytes: number;
  sourceHeight: number | null;
  hasAudio: boolean;
  muteAudio: boolean;
  resolutionCap: VideoResolutionCap;
}): DiscordEncodingPlan {
  const safeDuration = Math.max(0.5, Number.isFinite(params.durationSec) ? params.durationSec : 10);
  const safeTargetMB = Math.max(1, Number.isFinite(params.targetMB) ? params.targetMB : 10);
  const targetBytes = Math.floor(safeTargetMB * 1024 * 1024 * SAFE_FILL_RATIO);

  // Total available bitrate in kbps
  const totalBitrateKbps = Math.floor((targetBytes * 8) / (safeDuration * 1000));

  // Choose audio bitrate proportionally so video always gets the lion's share
  let audioBitrateKbps = 0;
  if (params.hasAudio && !params.muteAudio) {
    if (totalBitrateKbps >= 1400) {
      audioBitrateKbps = 128;
    } else if (totalBitrateKbps >= 700) {
      audioBitrateKbps = 96;
    } else if (totalBitrateKbps >= 320) {
      audioBitrateKbps = 64;
    } else if (totalBitrateKbps >= 160) {
      audioBitrateKbps = 48;
    } else {
      audioBitrateKbps = 32;
    }
  }

  // Reserve a small mux overhead (~2% or min 24 kbps)
  const muxOverheadKbps = Math.max(24, Math.floor(totalBitrateKbps * 0.02));
  let videoBitrateKbps = Math.max(80, totalBitrateKbps - audioBitrateKbps - muxOverheadKbps);

  // Prevent inflating a short/already-small video beyond a sensible bitrate ceiling
  // (~25 Mbps max, or if source is already well below target, don't exceed ~1.1x source bitrate)
  const sourceBitrateKbps =
    params.sourceSizeBytes > 0
      ? Math.floor((params.sourceSizeBytes * 8) / (safeDuration * 1000))
      : 0;

  let useCrfCap = false;
  if (videoBitrateKbps > 16000) {
    videoBitrateKbps = 16000;
    useCrfCap = true;
  } else if (sourceBitrateKbps > 0 && params.sourceSizeBytes <= targetBytes * 0.92) {
    // Source is already under the Discord limit: cap bitrate near source so we don't inflate file size
    videoBitrateKbps = Math.max(150, Math.min(videoBitrateKbps, Math.ceil(sourceBitrateKbps * 0.95)));
    useCrfCap = true;
  }

  // Determine vertical resolution cap
  let maxHeight: number | null = null;
  if (params.resolutionCap !== 'auto') {
    const requested = Number(params.resolutionCap);
    if (!params.sourceHeight || params.sourceHeight > requested) {
      maxHeight = requested;
    }
  } else {
    // Smart auto-scaling based on available video bitrate to avoid macroblocking
    let recommendedHeight: number | null = null;
    if (videoBitrateKbps < 320) {
      recommendedHeight = 360;
    } else if (videoBitrateKbps < 750) {
      recommendedHeight = 480;
    } else if (videoBitrateKbps < 1800) {
      recommendedHeight = 720;
    } else if (videoBitrateKbps < 4500) {
      recommendedHeight = 1080;
    }

    if (recommendedHeight !== null && (!params.sourceHeight || params.sourceHeight > recommendedHeight)) {
      maxHeight = recommendedHeight;
    }
  }

  return {
    targetBytes,
    videoBitrateKbps,
    audioBitrateKbps,
    maxHeight,
    useCrfCap,
  };
}
