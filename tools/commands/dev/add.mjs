import { quiet } from '../../lib/run.mjs';
import { CliError, ok } from '../../lib/ui.mjs';

export default {
  name: 'add',
  group: 'Разработка',
  summary: 'добавить библиотеку в проект',
  args: '<пакет...>',
  maxArgs: 20,
  details: 'Ставит последнюю версию и записывает её в package.json. Всё, что не попадает на телефон, ставить с --dev.',
  options: {
    dev: { type: 'boolean', short: 'd', help: 'нужна только для разработки: сборка, тесты, проверки' },
  },
  examples: ['add konva', 'add vitest --dev'],
  async run({ args, opts }) {
    if (!args.length) throw new CliError('Не указан пакет', 'Пример: ./klient add konva');
    const bad = args.find(name => !/^(@[\w.-]+\/)?[\w.-]+(@[\w.^~-]+)?$/.test(name) || name.startsWith('-'));
    if (bad) throw new CliError(`«${bad}» не похоже на имя пакета`);
    await quiet('npm', ['install', '--no-fund', '--no-audit', opts.dev ? '--save-dev' : '--save', ...args]);
    ok(`добавлено: ${args.join(', ')}`);
  },
};
