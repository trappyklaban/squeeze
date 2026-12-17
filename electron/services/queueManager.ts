import type { JobProgressEvent, OptimizationRequest } from '../../src/types/squeeze';
import { computeSavingsPercent } from '../../src/utils/format';
import { optimizeImage } from './imageProcessor';
import { resolveOutputPath } from './outputPath';
import { processVideo, type VideoJobHandle } from './videoProcessor';

interface QueuedTask {
  request: OptimizationRequest;
  bufferOverride?: Buffer;
  onProgress: (event: JobProgressEvent) => void;
}

const MAX_VIDEO_CONCURRENCY = 1;
const MAX_IMAGE_CONCURRENCY = 3;

const videoQueue: QueuedTask[] = [];
const imageQueue: QueuedTask[] = [];
let activeVideoCount = 0;
let activeImageCount = 0;

const activeHandles = new Map<string, VideoJobHandle>();
const cancelledIds = new Set<string>();

function pumpQueues(): void {
  while (activeVideoCount < MAX_VIDEO_CONCURRENCY && videoQueue.length > 0) {
    const task = videoQueue.shift()!;
    if (cancelledIds.has(task.request.id)) {
      cancelledIds.delete(task.request.id);
      continue;
    }
    activeVideoCount += 1;
    void runTask(task).finally(() => {
      activeVideoCount -= 1;
      pumpQueues();
    });
  }

  while (activeImageCount < MAX_IMAGE_CONCURRENCY && imageQueue.length > 0) {
    const task = imageQueue.shift()!;
    if (cancelledIds.has(task.request.id)) {
      cancelledIds.delete(task.request.id);
      continue;
    }
    activeImageCount += 1;
    void runTask(task).finally(() => {
      activeImageCount -= 1;
      pumpQueues();
    });
  }
}

async function runTask(task: QueuedTask): Promise<void> {
  const { request, bufferOverride, onProgress } = task;

  const targetMB =
    request.mode === 'discord'
      ? request.discord?.targetMB
      : request.mode === 'trim' && request.trim?.applyDiscordLimit
        ? request.trim.limitMB
        : undefined;

  const outputPath = resolveOutputPath({
    inputPath: request.inputPath,
    mode: request.mode,
    outputMode: request.outputMode,
    outputDir: request.outputDir,
    targetMB,
    imageFormat: request.image?.format,
  });

  onProgress({
    id: request.id,
    status: 'processing',
    progress: 5,
    stageLabel: null,
  });

  try {
    if (request.mediaKind === 'image') {
      const settings = request.image ?? {
        format: 'webp',
        quality: 80,
        maxWidth: 0,
        stripMetadata: true,
      };
      const result = await optimizeImage({
        input: bufferOverride ?? request.inputPath,
        outputPath,
        settings,
      });

      if (cancelledIds.has(request.id)) {
        cancelledIds.delete(request.id);
        onProgress({ id: request.id, status: 'cancelled', progress: 0 });
        return;
      }

      onProgress({
        id: request.id,
        status: 'completed',
        progress: 100,
        outputPath: result.outputPath,
        outputSize: result.outputSize,
        savingsPercent: computeSavingsPercent(request.inputSize, result.outputSize),
        speed: null,
        eta: null,
        stageLabel: null,
      });
      return;
    }

    const result = await processVideo({
      request,
      outputPath,
      onProgress: (update) => {
        onProgress({
          id: request.id,
          status: 'processing',
          progress: update.progress,
          stageLabel: update.stageLabel,
          speed: update.speed,
          eta: update.eta,
        });
      },
      onRegisterHandle: (handle) => {
        activeHandles.set(request.id, handle);
      },
    });

    activeHandles.delete(request.id);

    onProgress({
      id: request.id,
      status: 'completed',
      progress: 100,
      outputPath: result.outputPath,
      outputSize: result.outputSize,
      savingsPercent: computeSavingsPercent(request.inputSize, result.outputSize),
      speed: null,
      eta: null,
      stageLabel: null,
    });
  } catch (err) {
    activeHandles.delete(request.id);
    const message = err instanceof Error ? err.message : 'Optimization failed';
    if (message === 'CANCELLED' || cancelledIds.has(request.id)) {
      cancelledIds.delete(request.id);
      onProgress({
        id: request.id,
        status: 'cancelled',
        progress: 0,
        speed: null,
        eta: null,
        stageLabel: null,
      });
      return;
    }

    onProgress({
      id: request.id,
      status: 'error',
      progress: 0,
      error: message,
      speed: null,
      eta: null,
      stageLabel: null,
    });
  }
}

export function enqueueOptimization(
  request: OptimizationRequest,
  onProgress: (event: JobProgressEvent) => void,
  bufferOverride?: Buffer
): void {
  const task: QueuedTask = { request, bufferOverride, onProgress };
  if (request.mediaKind === 'image') {
    imageQueue.push(task);
  } else {
    videoQueue.push(task);
  }
  pumpQueues();
}

export function cancelJob(id: string): boolean {
  cancelledIds.add(id);

  const vIdx = videoQueue.findIndex((t) => t.request.id === id);
  if (vIdx !== -1) {
    videoQueue.splice(vIdx, 1);
    return true;
  }

  const iIdx = imageQueue.findIndex((t) => t.request.id === id);
  if (iIdx !== -1) {
    imageQueue.splice(iIdx, 1);
    return true;
  }

  const handle = activeHandles.get(id);
  if (handle) {
    handle.cancel();
    return true;
  }

  return false;
}

export function cancelAllJobs(): void {
  videoQueue.length = 0;
  imageQueue.length = 0;
  for (const [id, handle] of activeHandles.entries()) {
    cancelledIds.add(id);
    handle.cancel();
  }
  activeHandles.clear();
}
