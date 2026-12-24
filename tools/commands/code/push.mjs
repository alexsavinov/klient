import { branch, git, unpushed } from '../../lib/git.mjs';
import { info, ok } from '../../lib/ui.mjs';

export default {
  name: 'push',
  group: 'Код',
  summary: 'отправить готовые коммиты на GitHub',
  details: 'Сайт от этого не меняется: для него release или deploy. Историю на GitHub никогда не перезаписывает.',
  options: {
    'dry-run': { type: 'boolean', short: 'n', help: 'показать, что уйдёт, и ничего не отправлять' },
  },
  examples: ['push', 'push --dry-run'],
  run({ opts }) {
    const commits = unpushed();
    if (!commits.length) return info('Отправлять нечего');
    console.log(commits.map(c => `  ${c}`).join('\n'));
    if (opts['dry-run']) return info('Пробный запуск: ничего не отправлено');
    git('push', '-q', 'origin', branch());
    ok(`отправлено в ${branch()}`);
  },
};
