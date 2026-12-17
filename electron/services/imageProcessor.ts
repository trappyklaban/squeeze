import { statSync } from 'node:fs';
import sharp from 'sharp';
import type { ImageSettings } from '../../src/types/squeeze';

export interface OptimizeImageParams {
  input: string | Buffer;
  outputPath: string;
  settings: ImageSettings;
}

export interface OptimizeImageResult {
  outputPath: string;
  outputSize: number;
}

export async function optimizeImage(params: OptimizeImageParams): Promise<OptimizeImageResult> {
  const { input, outputPath, settings } = params;
  const quality = Math.max(1, Math.min(100, Math.round(settings.quality)));

  let pipeline = sharp(input, { animated: settings.format === 'webp', failOn: 'none' }).rotate();

  if (settings.maxWidth && settings.maxWidth > 0) {
    pipeline = pipeline.resize({
      width: settings.maxWidth,
      withoutEnlargement: true,
      fit: 'inside',
    });
  }

  if (!settings.stripMetadata) {
    pipeline = pipeline.withMetadata();
  }

  switch (settings.format) {
    case 'webp':
      pipeline = pipeline.webp({ quality, effort: 4 });
      break;
    case 'avif':
      pipeline = pipeline.avif({ quality, effort: 4 });
      break;
    case 'png':
      pipeline = pipeline.png({
        compressionLevel: 9,
        palette: quality < 100,
        quality: quality < 100 ? quality : 100,
      });
      break;
    case 'jpeg':
      pipeline = pipeline.flatten({ background: '#ffffff' }).jpeg({
        quality,
        mozjpeg: true,
      });
      break;
  }

  await pipeline.toFile(outputPath);
  const stat = statSync(outputPath);

  return {
    outputPath,
    outputSize: stat.size,
  };
}
