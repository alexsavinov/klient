import {
  compareSite,
  fetchPublished,
  liveVersion,
  publishedCommit,
  siteUrl,
  verifySite,
  waitForPages,
} from '../../lib/site.mjs';
import { CliError, ok } from '../../lib/ui.mjs';

export default {
  name: 'site',
  group: 'Публикация',
  summary: 'проверить, что сайт отдаёт именно то, что опубликовано',
  options: {
    wait: { type: 'boolean', short: 'w', help: 'дождаться, пока GitHub обновит сайт' },
  },
  examples: ['site', 'site --wait'],
  async run({ opts }) {
    fetchPublished();
    if (opts.wait) {
      await waitForPages(publishedCommit());
      await verifySite();
    }
    const { total, different } = await compareSite();
    if (different.length)
      throw new CliError(
        `Отличаются файлы: ${different.join(', ')}`,
        'Если публикация была только что: ./klient site --wait',
      );
    ok(`${siteUrl()} совпадает с опубликованным, файлов: ${total}, версия: ${(await liveVersion()) ?? 'неизвестна'}`);
  },
};
