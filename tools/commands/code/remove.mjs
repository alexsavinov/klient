import { git } from '../../lib/git.mjs';
import { capture } from '../../lib/run.mjs';
import { CliError, ok } from '../../lib/ui.mjs';

export default {
  name: 'remove',
  group: 'Код',
  summary: 'удалить файлы, которые потом можно вернуть из git',
  args: '<файл...>',
  maxArgs: 50,
  details: 'Откажется, если файла нет в git или в нём есть несохранённые правки: такое удаление необратимо.',
  examples: ['remove src/old.ts'],
  run({ args }) {
    if (!args.length) throw new CliError('Не указан файл', 'Пример: ./klient remove src/old.ts');
    for (const file of args) {
      if (capture('git', ['ls-files', '--error-unmatch', '--', file], { allowFail: true }) === null)
        throw new CliError(`${file}: нет в git, вернуть его не получится`);
      if (git('status', '--porcelain', '--', file)) throw new CliError(`${file}: есть несохранённые правки`);
    }
    git('rm', '-q', '--', ...args);
    ok(`удалено: ${args.join(', ')}`);
  },
};
