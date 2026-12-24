import { verify } from '../../lib/project.mjs';
import { ok } from '../../lib/ui.mjs';

export default {
  name: 'check',
  group: 'Проверка',
  summary: 'типы, форматирование и границы каталогов за пару секунд, без браузера',
  details: 'То же самое git проверяет перед каждым коммитом. Исправить форматирование: ./cosmo lint --fix',
  examples: ['check'],
  async run() {
    await verify();
    ok('типы и стиль в порядке');
  },
};
