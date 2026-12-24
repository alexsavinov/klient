import { typecheck } from '../lib/project.mjs';
import { ok } from '../lib/ui.mjs';

export default {
  name: 'check',
  group: 'Проверка',
  summary: 'быстро найти ошибки типов, без сборки и браузера',
  examples: ['check'],
  async run() {
    await typecheck();
    ok('ошибок типов нет');
  },
};
