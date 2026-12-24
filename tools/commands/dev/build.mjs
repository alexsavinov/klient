import { build, localVersion, typecheck } from '../../lib/project.mjs';
import { ok } from '../../lib/ui.mjs';

export default {
  name: 'build',
  group: 'Разработка',
  summary: 'проверить типы и собрать приложение в dist',
  examples: ['build'],
  async run() {
    await typecheck();
    await build();
    ok(`версия ${localVersion()} собрана в dist`);
  },
};
