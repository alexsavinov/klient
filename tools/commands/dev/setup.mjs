import { chmodSync } from 'node:fs';
import { join } from 'node:path';
import { git, repo } from '../../lib/git.mjs';
import { bin, capture, live, quiet, ROOT } from '../../lib/run.mjs';
import { ok } from '../../lib/ui.mjs';

export default {
  name: 'setup',
  group: 'Разработка',
  summary: 'подготовить проект: зависимости, защита коммитов, почта для git',
  details:
    'Запускать после клонирования и после изменения package.json. Повторный запуск безопасен.\nПервый раз: npm run cosmo -- setup',
  options: {
    browsers: { type: 'boolean', help: 'скачать браузеры для тестов (несколько сотен МБ)' },
  },
  examples: ['setup', 'setup --browsers'],
  async run({ opts }) {
    await quiet('npm', ['install', '--no-fund', '--no-audit']);
    ok('зависимости установлены');

    for (const file of ['cosmo', 'tools/hooks/commit-msg', 'tools/hooks/pre-commit']) {
      chmodSync(join(ROOT, file), 0o755);
    }
    git('config', '--local', 'core.hooksPath', 'tools/hooks');
    ok('git отклонит коммит с ошибками стиля или со сведениями об авторстве ИИ');

    const email = capture('git', ['config', '--local', 'user.email'], { allowFail: true }) ?? '';
    if (!email.endsWith('@users.noreply.github.com')) {
      const { owner } = repo();
      const id = capture('gh', ['api', `users/${owner}`, '--jq', '.id']);
      git('config', '--local', 'user.name', owner);
      git('config', '--local', 'user.email', `${id}+${owner}@users.noreply.github.com`);
    }
    ok('личная почта в коммиты не попадёт');

    if (opts.browsers) {
      await live(bin('playwright-core'), ['install', 'webkit', 'chromium']);
      ok('браузеры для тестов установлены');
    }
  },
};
