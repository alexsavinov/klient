import { changes, requireMain, requirePrivateEmail, unpushed } from '../../lib/git.mjs';
import { build, localVersion, verify } from '../../lib/project.mjs';
import { fetchPublished, liveVersion, publishDist, siteUrl, verifySite, waitForPages } from '../../lib/site.mjs';
import { CliError, info, ok } from '../../lib/ui.mjs';
import { runTests } from '../check/test.mjs';

/** Собирает, публикует и сверяет сайт. Вызывающий отвечает за тесты и чистую рабочую папку. */
export async function publish() {
  await build();
  fetchPublished();
  const commit = publishDist(localVersion());
  ok('сборка отправлена в gh-pages, жду GitHub');
  await waitForPages(commit);
  const total = await verifySite();
  ok(`версия ${localVersion()} на сайте, совпадают все файлы (${total}): ${siteUrl()}`);
}

export default {
  name: 'deploy',
  group: 'Публикация',
  summary: 'опубликовать уже закоммиченную версию на сайте',
  details:
    'Перед публикацией проверит: ветка main, всё закоммичено и отправлено, версия новая, тесты проходят.\nПосле публикации дождётся GitHub и сверит каждый файл на сайте.',
  options: {
    'skip-tests': { type: 'boolean', help: 'не запускать тесты в браузерах' },
    'same-version': { type: 'boolean', help: 'разрешить публикацию с тем же номером версии' },
    'dry-run': { type: 'boolean', short: 'n', help: 'только проверки, без публикации' },
  },
  examples: ['deploy --dry-run', 'deploy', 'deploy --same-version'],
  async run({ opts }) {
    requireMain();
    requirePrivateEmail();
    if (changes().length) throw new CliError('Есть незакоммиченные изменения', 'Сохранить: ./cosmo commit "…"');
    if (unpushed().length) throw new CliError('Есть неотправленные коммиты', 'Отправить: ./cosmo push');
    if (!opts['same-version'] && (await liveVersion()) === localVersion()) {
      throw new CliError(
        `Версия ${localVersion()} уже на сайте`,
        'Поднять: ./cosmo version patch, или разрешить: --same-version',
      );
    }
    await verify();
    if (!opts['skip-tests']) await runTests();
    if (opts['dry-run']) return info(`Пробный запуск: версия ${localVersion()} готова, ничего не опубликовано`);
    await publish();
  },
};
