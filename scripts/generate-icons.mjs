import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import pngToIco from 'png-to-ico';

const svgBuffer = readFileSync('assets/icon.svg');

// 512x512 PNG for README, macOS, Linux
await sharp(svgBuffer).resize(512, 512).png().toFile('assets/icon.png');

// Multi-size PNG buffers for crisp Windows .ico
const sizes = [16, 24, 32, 48, 64, 128, 256];
const pngBuffers = await Promise.all(
  sizes.map((size) => sharp(svgBuffer).resize(size, size).png().toBuffer())
);

const icoBuffer = await pngToIco(pngBuffers);
writeFileSync('assets/icon.ico', icoBuffer);

console.log('Generated assets/icon.png (512x512) and assets/icon.ico (multi-size)');
