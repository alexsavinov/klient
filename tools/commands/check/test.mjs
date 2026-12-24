import { build } from '../../lib/project.mjs';
import { bin, live, quiet } from '../../lib/run.mjs';
import { CliError, info, ok } from '../../lib/ui.mjs';

const VITEST = ['--config', 'tests/vitest.config.ts'];
const PLAYWRIGHT = ['test', '--config', 'tests/playwright.config.ts'];
const DATE = '24.12.2026';

async function runUnit(filters = []) {
  const output = await quiet(bin('vitest'), ['run', ...VITEST, ...filters], { lines: 80, timeout: 60000 });
  ok(`юнит-тесты: ${/Tests\s+(.+)/.exec(output)?.[1] ?? 'прошли'}`);
}

/** Две версии приложения: вторая нужна, чтобы проверить обновление. По очереди, вместе Vite не разрешает. */
async function buildForE2e() {
  await build({ outDir: '.out/site/current', version: '1.0.0', date: DATE });
  await build({ outDir: '.out/site/next', version: '2.0.0', date: DATE });
}

async function runE2e(args = []) {
  try {
    const output = await quiet(bin('playwright'), [...PLAYWRIGHT, ...args], { lines: 80, timeout: 300000 });
    ok(`сценарии: ${output.match(/\d+ (?:passed|skipped).*/g)?.join(', ') ?? 'прошли'}`);
  } catch (e) {
    throw new CliError(
      e.message,
      'Повторить только упавшие: ./klient test e2e --failed. Разбор по шагам: ./klient test e2e --report',
    );
  }
}

/** Всё подряд: сначала быстрые тесты, чтобы не ждать браузеров, если ошибка простая. */
export async function runTests() {
  await runUnit();
  await buildForE2e();
  await runE2e();
}

function testUnit(filters, opts) {
  if (opts.watch) return live(bin('vitest'), [...VITEST, ...filters]);
  if (opts.coverage) return live(bin('vitest'), ['run', ...VITEST, '--coverage', ...filters]);
  return runUnit(filters);
}

async function testE2e(filters, opts) {
  if (opts.report) return live(bin('playwright'), ['show-report', '.out/report']);
  if (!opts['no-build']) await buildForE2e();
  const args = [
    ...filters,
    ...(opts.browser ? ['--project', opts.browser] : []),
    ...(opts.failed ? ['--last-failed'] : []),
    ...(opts['update-screens'] ? ['--update-snapshots'] : []),
  ];
  if (opts.ui) return live(bin('playwright'), [...PLAYWRIGHT, ...args, '--ui']);
  await runE2e(args);
  if (opts['update-screens']) info('Эталонные снимки обновлены: tests/e2e/screens. Просмотри их перед коммитом');
}

const KINDS = { unit: testUnit, e2e: testE2e };

export default {
  name: 'test',
  group: 'Проверка',
  summary: 'юнит-тесты и сценарии в браузерах',
  args: '[unit|e2e] [часть имени файла...]',
  maxArgs: 20,
  details:
    'Без аргументов запускает всё.\nunit: логика, база и отдельные компоненты, пара секунд, без браузера.\ne2e: сценарии человека в движках Safari и Chrome.',
  options: {
    watch: { type: 'boolean', short: 'w', help: 'unit: перезапускать при каждой правке' },
    coverage: { type: 'boolean', help: 'unit: показать, какой код не покрыт тестами' },
    browser: { type: 'string', short: 'b', value: 'safari|chrome', help: 'e2e: только в одном браузере' },
    failed: { type: 'boolean', help: 'e2e: только упавшие в прошлый раз' },
    ui: { type: 'boolean', help: 'e2e: окно, где сценарий виден по шагам' },
    report: { type: 'boolean', help: 'e2e: открыть отчёт о прошлом запуске' },
    'update-screens': { type: 'boolean', help: 'e2e: принять нынешний вид экранов за эталон' },
    'no-build': { type: 'boolean', help: 'e2e: взять прошлую тестовую сборку' },
  },
  examples: ['test', 'test unit --watch', 'test unit archive', 'test e2e backup -b safari', 'test e2e --failed'],
  async run({ args: [kind, ...filters], opts }) {
    if (!kind) {
      if (Object.keys(opts).length)
        throw new CliError('Параметрам нужен вид тестов', 'Например: ./klient test e2e --failed');
      return runTests();
    }
    if (!KINDS[kind]) throw new CliError(`Нет тестов «${kind}»`, 'Есть: unit, e2e');
    await KINDS[kind](filters, opts);
  },
};
