// Версия и сборка приложения.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { bin, live, quiet, ROOT } from './run.mjs';

export const localVersion = () => JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version;
export const typecheck = () => quiet(bin('tsc'), []);
const BIOME = ['check', '--error-on-warnings', '--max-diagnostics=100'];
/** Стиль, ошибки и границы каталогов по biome.json. С fix исправляет то, что можно исправить без риска. */
export const lint = ({ fix = false } = {}) => live(bin('biome'), [...BIOME, ...(fix ? ['--write'] : [])]);
/** Всё, что проверяется без браузера. Обязательно перед каждой публикацией. */
export const verify = () => Promise.all([typecheck(), quiet(bin('biome'), BIOME)]);
export const build = ({ outDir = 'dist', version } = {}) =>
  quiet(bin('vite'), ['build', '--outDir', outDir, '--emptyOutDir'], {
    env: version ? { COSMO_VERSION: version } : {},
  });
