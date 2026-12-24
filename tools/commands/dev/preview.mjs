import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { build } from '../../lib/project.mjs';
import { bin, live, ROOT } from '../../lib/run.mjs';

export default {
  name: 'preview',
  group: 'Разработка',
  summary: 'открыть собранное приложение, как оно будет на сайте',
  details: 'Работает до Ctrl+C. Если сборки ещё нет, сначала соберёт.',
  options: {
    port: { type: 'string', short: 'p', value: 'номер', help: 'порт, по умолчанию 4173' },
    build: { type: 'boolean', short: 'b', help: 'пересобрать перед запуском' },
  },
  examples: ['preview', 'preview --build'],
  async run({ opts }) {
    if (opts.build || !existsSync(join(ROOT, 'dist', 'index.html'))) await build();
    await live(bin('vite'), ['preview', '--port', opts.port ?? '4173', '--strictPort']);
  },
};
