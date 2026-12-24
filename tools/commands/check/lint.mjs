import { lint } from '../../lib/project.mjs';

export default {
  name: 'lint',
  group: 'Проверка',
  summary: 'проверить форматирование, частые ошибки и границы каталогов',
  details: 'Правила лежат в biome.json. Коммит с нарушениями git отклонит.',
  options: {
    fix: { type: 'boolean', short: 'f', help: 'отформатировать код и исправить то, что можно без риска' },
  },
  examples: ['lint', 'lint --fix'],
  run: ({ opts }) => lint({ fix: opts.fix }),
};
