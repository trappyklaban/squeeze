import { existsSync, mkdirSync } from 'node:fs';
import { basename, dirname, extname, join } from 'node:path';
import type { AppMode, ImageFormat, OutputMode } from '../../src/types/squeeze';

export interface ResolveOutputPathParams {
  inputPath: string;
  mode: AppMode;
  outputMode: OutputMode;
  outputDir: string;
  targetMB?: number;
  imageFormat?: ImageFormat;
  existsFn?: (path: string) => boolean;
}

function getTargetExtension(mode: AppMode, imageFormat?: ImageFormat): string {
  switch (mode) {
    case 'discord':
    case 'trim':
      return '.mp4';
    case 'gif':
      return '.gif';
    case 'image':
      if (imageFormat === 'jpeg') return '.jpg';
      return `.${imageFormat ?? 'webp'}`;
  }
}

function getTargetSuffix(mode: AppMode, inputExt: string, targetExt: string, targetMB?: number): string {
  switch (mode) {
    case 'discord': {
      const mb = Math.round(targetMB ?? 10);
      return `_${mb}mb`;
    }
    case 'trim':
      return '_clip';
    case 'gif':
      return '';
    case 'image':
      return inputExt.toLowerCase() === targetExt.toLowerCase() ? '_opt' : '';
  }
}

export function resolveOutputPath(params: ResolveOutputPathParams): string {
  const exists = params.existsFn ?? existsSync;
  const inputExt = extname(params.inputPath);
  const rawBase = basename(params.inputPath, inputExt) || 'output';
  const targetExt = getTargetExtension(params.mode, params.imageFormat);
  const suffix = getTargetSuffix(params.mode, inputExt, targetExt, params.targetMB);

  const dir =
    params.outputMode === 'folder' && params.outputDir
      ? params.outputDir
      : dirname(params.inputPath);

  if (!params.existsFn) {
    mkdirSync(dir, { recursive: true });
  }

  let candidate = join(dir, `${rawBase}${suffix}${targetExt}`);
  let counter = 2;

  while (exists(candidate) || candidate.toLowerCase() === params.inputPath.toLowerCase()) {
    candidate = join(dir, `${rawBase}${suffix}_${counter}${targetExt}`);
    counter += 1;
  }

  return candidate;
}
