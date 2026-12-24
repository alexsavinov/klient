import { capture } from './run.mjs';
import { CliError } from './ui.mjs';

export const git = (...args) => capture('git', args);
export const branch = () => git('rev-parse', '--abbrev-ref', 'HEAD');
export const head = () => git('rev-parse', 'HEAD');
export const changes = () => git('status', '--porcelain').split('\n').filter(Boolean);
export const unpushed = () => {
  const log = capture('git', ['log', '--oneline', '@{upstream}..HEAD'], { allowFail: true });
  return log ? log.split('\n') : [];
};

export function requireMain() {
  if (branch() !== 'main') throw new CliError(`Сейчас ветка ${branch()}, а публикация идёт только из main`);
}

/** Репозиторий публичный: личная почта не должна попасть в коммит. */
export function requirePrivateEmail() {
  const email = capture('git', ['config', 'user.email'], { allowFail: true }) ?? '';
  if (!email.endsWith('@users.noreply.github.com')) {
    throw new CliError('В git указана личная почта, а репозиторий публичный', 'Исправить: ./klient setup');
  }
}

/** «владелец/имя» из адреса origin. */
export function repo() {
  const match = /github\.com[:/]([\w.-]+)\/([\w.-]+?)(?:\.git)?$/.exec(git('remote', 'get-url', 'origin'));
  if (!match) throw new CliError('origin не похож на репозиторий GitHub');
  return { owner: match[1], name: match[2], full: `${match[1]}/${match[2]}` };
}
