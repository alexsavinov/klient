// GitHub Pages: сайт раздаётся из ветки gh-pages, в ней лежит только собранное приложение.
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { git, head, repo } from './git.mjs';
import { capture, sleep } from './run.mjs';
import { CliError } from './ui.mjs';

const REF = 'refs/remotes/origin/gh-pages';
export const siteUrl = () => {
  const r = repo();
  return `https://${r.owner}.github.io/${r.name}/`;
};
export const fetchPublished = () => git('fetch', '-q', 'origin', `+refs/heads/gh-pages:${REF}`);
export const publishedCommit = () => git('rev-parse', REF);

/** Версия на сайте или null, если сайт недоступен либо собран до появления version.json. */
export async function liveVersion() {
  try {
    const res = await fetch(`${siteUrl()}version.json?t=${Date.now()}`, { signal: AbortSignal.timeout(15000) });
    return res.ok ? (await res.json()).version : null;
  } catch {
    return null;
  }
}

/** Кладёт dist в ветку gh-pages отдельным индексом: рабочая папка и текущая ветка не меняются. */
export function publishDist(version) {
  const dir = mkdtempSync(join(tmpdir(), 'klient-index-'));
  const env = { GIT_INDEX_FILE: join(dir, 'index') };
  try {
    capture('git', ['--work-tree=dist', 'add', '-A', '-f', '.'], { env });
    const tree = capture('git', ['write-tree'], { env });
    const commit = git('commit-tree', tree, '-p', publishedCommit(), '-m', `Deploy ${version} (${head().slice(0, 7)})`);
    git('push', '-q', 'origin', `${commit}:refs/heads/gh-pages`);
    git('update-ref', REF, commit);
    return commit;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export function pagesBuild() {
  const json = capture('gh', ['api', `repos/${repo().full}/pages/builds/latest`], { allowFail: true });
  if (!json) return null;
  const { status, commit, error } = JSON.parse(json);
  return { status, commit, error: error?.message };
}

export async function waitForPages(commit, seconds = 180) {
  const deadline = Date.now() + seconds * 1000;
  while (Date.now() < deadline) {
    const build = pagesBuild();
    if (build?.commit === commit && build.status === 'built') return;
    if (build?.commit === commit && build.status === 'errored')
      throw new CliError(`GitHub Pages не собрал сайт: ${build.error ?? 'причина не указана'}`);
    await sleep(5000);
  }
  throw new CliError(`GitHub Pages не обновился за ${seconds} с`, 'Проверить позже: ./klient site --wait');
}

const blobHash = data => createHash('sha1').update(`blob ${data.length}\0`).update(data).digest('hex');

/** Сравнивает каждый файл сайта с веткой gh-pages. Возвращает список отличающихся. */
export async function compareSite() {
  const files = git('ls-tree', '-r', REF)
    .split('\n')
    .map(line => /^\d+ blob ([0-9a-f]+)\t(.+)$/.exec(line))
    .filter(match => match && match[2] !== '.nojekyll')
    .map(([, hash, path]) => ({ hash, path }));
  const results = await Promise.all(
    files.map(async ({ hash, path }) => {
      const res = await fetch(siteUrl() + path, { signal: AbortSignal.timeout(20000) }).catch(() => null);
      const same = res?.ok && blobHash(Buffer.from(await res.arrayBuffer())) === hash;
      return same ? null : path;
    }),
  );
  return { total: files.length, different: results.filter(Boolean) };
}

/** Сразу после публикации CDN ещё может отдавать старые файлы, поэтому проверяем несколько раз. */
export async function verifySite(attempts = 6) {
  for (let i = 1; ; i++) {
    const result = await compareSite();
    if (!result.different.length) return result.total;
    if (i === attempts)
      throw new CliError(
        `На сайте отличаются файлы: ${result.different.join(', ')}`,
        'Возможно, ещё не обновился кэш. Повторить: ./klient site',
      );
    await sleep(5000);
  }
}
