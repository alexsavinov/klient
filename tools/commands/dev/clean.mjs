import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { OUT, ROOT } from '../../lib/run.mjs';
import { ok } from '../../lib/ui.mjs';

export default {
  name: 'clean',
  group: 'Разработка',
  summary: 'удалить сборку и результаты тестов (dist и .out)',
  details: 'Исходный код и зависимости не трогает.',
  examples: ['clean'],
  run() {
    for (const dir of [join(ROOT, 'dist'), OUT]) rmSync(dir, { recursive: true, force: true });
    ok('dist и .out удалены');
  },
};
