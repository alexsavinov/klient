// Версия и сборка приложения.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, bin, quiet } from './run.mjs';

export const localVersion = () => JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version;
export const typecheck = () => quiet(bin('tsc'), []);
export const build = ({ outDir = 'dist', version } = {}) =>
  quiet(bin('vite'), ['build', '--outDir', outDir, '--emptyOutDir'], { env: version ? { COSMO_VERSION: version } : {} });
