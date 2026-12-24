import { cpSync, existsSync, globSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { suites } from '../../../tests/suites.mjs';
import { build, typecheck } from '../../lib/project.mjs';
import { OUT, quiet, ROOT } from '../../lib/run.mjs';
import { bold, CliError, columns, info, ok, red, warn } from '../../lib/ui.mjs';

const names = Object.keys(suites);
const SHOTS = join(OUT, 'shots');
const BASELINE = join(OUT, 'baseline');

/** Точное сравнение снимков с эталоном: показывает, что правка кода не изменила вид экранов. */
function compareShots() {
  if (!existsSync(BASELINE))
    throw new CliError('Нет эталонных снимков', 'Сделать на исправном коде: ./cosmo test --save-shots');
  const shots = globSync('**/*.png', { cwd: BASELINE }).sort();
  const same = path =>
    existsSync(join(SHOTS, path)) && readFileSync(join(SHOTS, path)).equals(readFileSync(join(BASELINE, path)));
  const different = shots.filter(path => !same(path));
  ok(`совпали с эталоном: ${shots.length - different.length} из ${shots.length}`);
  for (const path of different) warn(`отличается: ${path}`);
}

/** Собирает две тестовые версии в .out и запускает наборы одновременно, каждый в своём процессе. */
export async function runTests(selected = names, { rebuild = true } = {}) {
  if (rebuild) {
    await typecheck();
    // По очереди: две сборки одного проекта сразу Vite не разрешает.
    await build({ outDir: '.out/site/current', version: '0.0.1-test' });
    await build({ outDir: '.out/site/next', version: '0.0.2-test' });
  }
  for (const name of selected) rmSync(join(SHOTS, name), { recursive: true, force: true });
  mkdirSync(SHOTS, { recursive: true });

  const failed = (
    await Promise.all(
      selected.map(async name => {
        const started = Date.now();
        try {
          await quiet(process.execPath, [join(ROOT, 'tests/run.mjs'), name], { timeout: 90000 });
          ok(`${name} (${((Date.now() - started) / 1000).toFixed(1)} с)`);
          return null;
        } catch (e) {
          console.error(`${red('✗')} ${bold(name)}\n${e.message}`);
          return name;
        }
      }),
    )
  ).filter(Boolean);
  info('Снимки экранов: .out/shots');
  if (failed.length)
    throw new CliError(
      `Не прошли: ${failed.join(', ')}`,
      `Повторить только их: ./cosmo test ${failed.join(' ')} --no-build`,
    );
}

export default {
  name: 'test',
  group: 'Проверка',
  summary: 'прогнать приложение в браузерах, как это делал бы человек',
  args: '[набор...]',
  maxArgs: names.length,
  details: `Без аргументов запускает все наборы одновременно. Наборы:\n${columns(Object.entries(suites).map(([name, s]) => [name, s.summary]))}`,
  options: {
    'no-build': { type: 'boolean', help: 'не пересобирать, взять прошлую тестовую сборку' },
    'save-shots': { type: 'boolean', help: 'запомнить снимки экранов как эталон' },
    'compare-shots': { type: 'boolean', help: 'сравнить снимки экранов с эталоном' },
    list: { type: 'boolean', short: 'l', help: 'только показать наборы' },
  },
  examples: ['test', 'test update', 'test flow-safari migration --no-build'],
  async run({ args, opts }) {
    if (opts.list) return console.log(columns(Object.entries(suites).map(([name, s]) => [name, s.summary])));
    const unknown = args.filter(a => !names.includes(a));
    if (unknown.length) throw new CliError(`Нет набора «${unknown.join(', ')}»`, `Есть: ${names.join(', ')}`);
    await runTests(args.length ? args : names, { rebuild: !opts['no-build'] });
    if (opts['compare-shots']) compareShots();
    if (opts['save-shots']) {
      rmSync(BASELINE, { recursive: true, force: true });
      cpSync(SHOTS, BASELINE, { recursive: true });
      ok('эталонные снимки сохранены');
    }
  },
};
