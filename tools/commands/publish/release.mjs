import { git, requireMain, requirePrivateEmail } from '../../lib/git.mjs';
import { localVersion, verify } from '../../lib/project.mjs';
import { info, ok } from '../../lib/ui.mjs';
import { runTests } from '../check/test.mjs';
import { checkMessage, commitAll } from '../code/commit.mjs';
import { publish } from './deploy.mjs';
import { bump, checkLevel } from './version.mjs';

export default {
  name: 'release',
  group: 'Публикация',
  summary: 'выпустить новую версию целиком, от тестов до сайта',
  args: '<patch|minor|major|1.2.3> "<что изменилось>"',
  maxArgs: 2,
  details:
    'По порядку: тесты, новый номер версии, коммит, отправка на GitHub, публикация, сверка сайта.\nЕсли тесты не прошли, ничего не меняется.',
  options: {
    'skip-tests': { type: 'boolean', help: 'не запускать тесты в браузерах' },
    'dry-run': { type: 'boolean', short: 'n', help: 'прогнать тесты и остановиться до изменений' },
  },
  examples: ['release patch "Fix photo rotation"', 'release minor "Add PIN code" --dry-run'],
  async run({ args: [level, message], opts }) {
    checkLevel(level);
    checkMessage(message);
    requireMain();
    requirePrivateEmail();
    await verify();
    if (!opts['skip-tests']) await runTests();
    if (opts['dry-run']) return info(`Пробный запуск: сейчас ${localVersion()}, ничего не изменено`);
    ok(`версия ${bump(level)}`);
    ok(`коммит ${commitAll(message)}`);
    git('push', '-q', 'origin', 'main');
    ok('отправлено в main');
    await publish();
  },
};
