import { localVersion } from '../../lib/project.mjs';
import { capture } from '../../lib/run.mjs';
import { liveVersion } from '../../lib/site.mjs';
import { CliError, columns, ok } from '../../lib/ui.mjs';

export const LEVELS = ['patch', 'minor', 'major'];
export function checkLevel(level) {
  if (!LEVELS.includes(level) && !/^\d+\.\d+\.\d+$/.test(level ?? '')) {
    throw new CliError(`Непонятная версия «${level ?? ''}»`, 'Нужно patch, minor, major или номер вида 1.2.3');
  }
}
/** Меняет версию в package.json и package-lock.json, без коммита и тега. */
export function bump(level) {
  capture('npm', ['version', level, '--no-git-tag-version']);
  return localVersion();
}

export default {
  name: 'version',
  group: 'Публикация',
  summary: 'показать или поднять версию приложения',
  args: '[patch|minor|major|1.2.3]',
  maxArgs: 1,
  details:
    'patch: исправления (0.4.0 → 0.4.1)\nminor: новые функции (0.4.0 → 0.5.0)\nmajor: большие перемены (0.4.0 → 1.0.0)',
  examples: ['version', 'version minor'],
  async run({ args: [level] }) {
    if (!level)
      return console.log(
        columns([
          ['в коде', localVersion()],
          ['на сайте', (await liveVersion()) ?? 'неизвестна'],
        ]),
      );
    checkLevel(level);
    const before = localVersion();
    ok(`${before} → ${bump(level)}`);
  },
};
