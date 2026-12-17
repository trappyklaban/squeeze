import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const outDir = '.test-dist';
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const testFiles = readdirSync('tests')
  .filter((name) => name.endsWith('.test.ts'))
  .map((name) => join('tests', name));

if (testFiles.length === 0) {
  console.log('No test files found.');
  process.exit(0);
}

await build({
  entryPoints: testFiles,
  outdir: outDir,
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node20',
  external: ['electron', 'ffmpeg-static', 'sharp'],
  outExtension: { '.js': '.cjs' },
});

const builtTests = readdirSync(outDir)
  .filter((name) => name.endsWith('.cjs'))
  .map((name) => join(outDir, name));

try {
  execFileSync(process.execPath, ['--test', ...builtTests], { stdio: 'inherit' });
} finally {
  rmSync(outDir, { recursive: true, force: true });
}
