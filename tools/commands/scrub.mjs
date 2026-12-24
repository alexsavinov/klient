import { findAttribution } from '../lib/attribution.mjs';
import { git, head, requireMain, requirePrivateEmail } from '../lib/git.mjs';
import { capture } from '../lib/run.mjs';
import { CliError, info, ok } from '../lib/ui.mjs';

const FIELDS = ['tree', 'parents', 'an', 'ae', 'ad', 'cn', 'ce', 'cd', 'message'];
const read = hash => {
  const values = git('show', '-s', '--format=%T%x00%P%x00%an%x00%ae%x00%aI%x00%cn%x00%ce%x00%cI%x00%B', hash).split('\0');
  return Object.fromEntries(FIELDS.map((name, i) => [name, values[i]]));
};
const clean = message => message.split('\n').filter(line => !findAttribution(line)).join('\n').trim();
const remoteMain = () => git('ls-remote', 'origin', 'refs/heads/main').split('\t')[0];

/** Пересоздаёт коммиты с теми же файлами, авторами и датами. Нетронутое начало истории сохраняет свои хеши. */
function rewrite(hashes) {
  const renamed = new Map();
  for (const hash of hashes) {
    const c = read(hash);
    const parents = c.parents.split(' ').filter(Boolean);
    const newParents = parents.map(p => renamed.get(p) ?? p);
    if (!findAttribution(c.message) && parents.every((p, i) => p === newParents[i])) continue;
    renamed.set(hash, capture('git', ['commit-tree', c.tree, ...newParents.flatMap(p => ['-p', p]), '-m', clean(c.message)], {
      env: {
        GIT_AUTHOR_NAME: c.an, GIT_AUTHOR_EMAIL: c.ae, GIT_AUTHOR_DATE: c.ad,
        GIT_COMMITTER_NAME: c.cn, GIT_COMMITTER_EMAIL: c.ce, GIT_COMMITTER_DATE: c.cd,
      },
    }));
  }
  return renamed.get(hashes.at(-1));
}

export default {
  name: 'scrub',
  group: 'Код',
  summary: 'убрать из старых коммитов main сведения об авторстве ИИ',
  details: 'Переписывает историю main локально и на GitHub. Файлы, авторы и даты не меняются, меняются хеши коммитов.\nСтарая история остаётся на этом компьютере в refs/backup. Если на GitHub появилось что-то новое, команда откажется.',
  options: {
    'dry-run': { type: 'boolean', short: 'n', help: 'показать, какие коммиты изменятся, и ничего не делать' },
  },
  examples: ['scrub --dry-run', 'scrub'],
  run({ opts }) {
    requireMain();
    requirePrivateEmail();
    const before = head();
    if (remoteMain() !== before) throw new CliError('main здесь и на GitHub отличаются', 'Сначала ./cosmo push, потом повторить');

    const hashes = git('rev-list', '--reverse', '--topo-order', 'HEAD').split('\n');
    const dirty = hashes.filter(h => findAttribution(read(h).message));
    if (!dirty.length) return info('Сведений об авторстве ИИ в коммитах нет');
    for (const h of dirty) {
      const { message } = read(h);
      if (!clean(message)) throw new CliError(`${h.slice(0, 7)}: после очистки сообщение станет пустым`);
      console.log(`  ${h.slice(0, 7)}  ${clean(message).split('\n')[0]}`);
      for (const line of message.split('\n').filter(findAttribution)) console.log(`           − ${line}`);
    }
    if (opts['dry-run']) return info(`Пробный запуск: изменится сообщений: ${dirty.length} из ${hashes.length}, ничего не сделано`);

    const after = rewrite(hashes);
    const left = git('rev-list', after).split('\n');
    if (left.length !== hashes.length || left.some(h => findAttribution(read(h).message))) throw new CliError('Проверка новой истории не прошла, ничего не изменено');
    if (git('rev-parse', `${after}^{tree}`) !== git('rev-parse', `${before}^{tree}`)) throw new CliError('Файлы в новой истории отличаются, ничего не изменено');

    const backup = `refs/backup/main-${before.slice(0, 7)}`;
    git('update-ref', backup, before);
    // Сначала GitHub: если он откажет, локальная ветка останется прежней.
    git('push', '-q', `--force-with-lease=refs/heads/main:${before}`, 'origin', `${after}:refs/heads/main`);
    git('update-ref', 'refs/heads/main', after, before);
    git('update-ref', 'refs/remotes/origin/main', after);
    if (remoteMain() !== after) throw new CliError('На GitHub не та история, что ожидалась', `Старая сохранена в ${backup}`);
    ok(`история переписана: ${before.slice(0, 7)} → ${after.slice(0, 7)}, коммитов: ${left.length}, файлы те же`);
    info(`Старая история на этом компьютере: ${backup}`);
  },
};
