import { findAttribution } from '../../lib/attribution.mjs';
import { branch, changes, git, requirePrivateEmail } from '../../lib/git.mjs';
import { CliError, info, ok } from '../../lib/ui.mjs';

export function checkMessage(message) {
  if (!message?.trim()) throw new CliError('Нужно сообщение коммита', 'Пример: ./klient commit "Add PIN code"');
  const found = findAttribution(message);
  if (found) throw new CliError(`В сообщении есть «${found}»: сведения об авторстве ИИ в коммитах запрещены`);
}

/** Коммитит все изменения. Возвращает короткий хеш. */
export function commitAll(message, body) {
  requirePrivateEmail();
  git('add', '-A');
  git('commit', '-q', '-m', message, ...(body ? ['-m', body] : []));
  return git('rev-parse', '--short', 'HEAD');
}

export default {
  name: 'commit',
  group: 'Код',
  summary: 'сохранить все изменения в git',
  args: '"<сообщение>"',
  maxArgs: 1,
  details:
    'Отклоняет код с ошибками типов и стиля, сообщения со сведениями об авторстве ИИ и коммиты с личной почтой.\nИсправить форматирование: ./klient lint --fix',
  options: {
    body: { type: 'string', short: 'b', value: 'текст', help: 'подробное описание под заголовком' },
    push: { type: 'boolean', short: 'p', help: 'сразу отправить на GitHub' },
    'dry-run': { type: 'boolean', short: 'n', help: 'показать, что войдёт, и ничего не делать' },
  },
  examples: ['commit "Add PIN code"', 'commit "Fix photo rotation" --push', 'commit "Add PIN code" --dry-run'],
  run({ args: [message], opts }) {
    checkMessage(message);
    if (opts.body) checkMessage(opts.body);
    const files = changes();
    if (!files.length) throw new CliError('Изменений нет');
    console.log(files.map(f => `  ${f}`).join('\n'));
    if (opts['dry-run']) return info('Пробный запуск: ничего не сохранено');
    ok(`коммит ${commitAll(message, opts.body)}`);
    if (opts.push) {
      git('push', '-q', 'origin', branch());
      ok(`отправлено в ${branch()}`);
    }
  },
};
