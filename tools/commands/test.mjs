import { mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { build, typecheck } from '../lib/project.mjs';
import { OUT, ROOT, quiet } from '../lib/run.mjs';
import { CliError, bold, columns, info, ok, red } from '../lib/ui.mjs';
import { suites } from '../tests/suites.mjs';

const names = Object.keys(suites);

/** Собирает две тестовые версии в .out и запускает наборы одновременно, каждый в своём процессе. */
export async function runTests(selected = names, { rebuild = true } = {}) {
  if (rebuild) {
    await typecheck();
    await Promise.all([
      build({ outDir: '.out/site/current', version: '0.0.1-test' }),
      build({ outDir: '.out/site/next', version: '0.0.2-test' }),
    ]);
  }
  const shots = join(OUT, 'shots');
  for (const name of selected) rmSync(join(shots, name), { recursive: true, force: true });
  mkdirSync(shots, { recursive: true });

  const failed = (await Promise.all(selected.map(async name => {
    const started = Date.now();
    try {
      await quiet(process.execPath, [join(ROOT, 'tools/tests/run.mjs'), name], { timeout: 90000 });
      ok(`${name} (${((Date.now() - started) / 1000).toFixed(1)} с)`);
      return null;
    } catch (e) {
      console.error(`${red('✗')} ${bold(name)}\n${e.message}`);
      return name;
    }
  }))).filter(Boolean);
  info('Снимки экранов: .out/shots');
  if (failed.length) throw new CliError(`Не прошли: ${failed.join(', ')}`, `Повторить только их: ./cosmo test ${failed.join(' ')} --no-build`);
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
    list: { type: 'boolean', short: 'l', help: 'только показать наборы' },
  },
  examples: ['test', 'test update', 'test flow-safari migration --no-build'],
  async run({ args, opts }) {
    if (opts.list) return console.log(columns(Object.entries(suites).map(([name, s]) => [name, s.summary])));
    const unknown = args.filter(a => !names.includes(a));
    if (unknown.length) throw new CliError(`Нет набора «${unknown.join(', ')}»`, `Есть: ${names.join(', ')}`);
    await runTests(args.length ? args : names, { rebuild: !opts['no-build'] });
  },
};
