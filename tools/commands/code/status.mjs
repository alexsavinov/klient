import { branch, changes, unpushed } from '../../lib/git.mjs';
import { localVersion } from '../../lib/project.mjs';
import { liveVersion, pagesBuild, siteUrl } from '../../lib/site.mjs';
import { columns } from '../../lib/ui.mjs';

export default {
  name: 'status',
  group: 'Код',
  summary: 'что изменено, что не отправлено, какая версия на сайте',
  options: {
    offline: { type: 'boolean', help: 'не обращаться к сайту и GitHub' },
  },
  examples: ['status', 'status --offline'],
  async run({ opts }) {
    const changed = changes();
    const ahead = unpushed();
    const rows = [
      ['ветка', branch()],
      ['изменено файлов', String(changed.length)],
      ['не отправлено коммитов', String(ahead.length)],
      ['версия в коде', localVersion()],
    ];
    if (!opts.offline) {
      const build = pagesBuild();
      rows.push(
        ['версия на сайте', (await liveVersion()) ?? 'неизвестна'],
        ['сборка Pages', build?.status ?? 'неизвестна'],
        ['сайт', siteUrl()],
      );
    }
    console.log(columns(rows));
    for (const [title, list] of [
      ['Изменения', changed],
      ['Не отправлено', ahead],
    ]) {
      if (list.length) console.log(`\n${title}:\n${list.map(l => `  ${l}`).join('\n')}`);
    }
  },
};
