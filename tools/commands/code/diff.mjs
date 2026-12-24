import { git } from '../../lib/git.mjs';

export default {
  name: 'diff',
  group: 'Код',
  summary: 'показать незакоммиченные правки',
  args: '[файл...]',
  maxArgs: 50,
  details: 'package-lock.json скрыт, если не назван явно. Новые файлы перечисляет status.',
  options: {
    stat: { type: 'boolean', short: 's', help: 'только список файлов и число строк' },
  },
  examples: ['diff', 'diff --stat', 'diff src/db.ts'],
  run({ args, opts }) {
    const paths = args.length ? args : ['.', ':(exclude)package-lock.json'];
    console.log(git('diff', 'HEAD', ...(opts.stat ? ['--stat'] : []), '--', ...paths) || 'Правок нет');
  },
};
