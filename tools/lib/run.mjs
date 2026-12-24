// Запуск внешних программ. Всегда без оболочки, поэтому аргументы нельзя истолковать как команды.
import { spawn, spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CliError } from './ui.mjs';

export const ROOT = fileURLToPath(new URL('../..', import.meta.url));
export const OUT = join(ROOT, '.out');
export const bin = name => join(ROOT, 'node_modules', '.bin', name);
export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const missing = (program, e) =>
  new CliError(
    e.code === 'ENOENT' ? `Не найдена программа ${program}` : e.message,
    program.includes('node_modules') ? 'Установите зависимости: npm run klient -- setup' : undefined,
  );
const tail = (text, lines = 25) => text.trim().split('\n').slice(-lines).join('\n');

/** Возвращает вывод программы. С allowFail вместо ошибки вернёт null. */
export function capture(program, args, { env, allowFail = false } = {}) {
  const r = spawnSync(program, args, { cwd: ROOT, encoding: 'utf8', env: { ...process.env, ...env }, maxBuffer: 64e6 });
  if (r.error) {
    if (allowFail) return null;
    throw missing(program, r.error);
  }
  if (r.status !== 0) {
    if (allowFail) return null;
    throw new CliError(`${program} ${args.slice(0, 2).join(' ')}: ${tail(r.stderr || r.stdout)}`);
  }
  return r.stdout.trimEnd();
}

/** Молча ждёт завершения, вывод показывает только при ошибке. */
export function quiet(program, args, { env, timeout, lines } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(program, args, {
      cwd: ROOT,
      env: { ...process.env, ...env },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    let timedOut = false;
    const timer =
      timeout &&
      setTimeout(() => {
        timedOut = true;
        child.kill();
      }, timeout);
    for (const stream of [child.stdout, child.stderr])
      stream.on('data', chunk => {
        output += chunk;
      });
    child.on('error', e => {
      clearTimeout(timer);
      reject(missing(program, e));
    });
    child.on('close', code => {
      clearTimeout(timer);
      if (code === 0) resolve(output);
      else reject(new CliError(`${timedOut ? `Не уложилось в ${timeout / 1000} с.\n` : ''}${tail(output, lines)}`));
    });
  });
}

/** Передаёт программе терминал: для серверов и долгих установок. */
export function live(program, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(program, args, { cwd: ROOT, stdio: 'inherit' });
    child.on('error', e => reject(missing(program, e)));
    child.on('close', (code, signal) =>
      code === 0 || signal === 'SIGINT' || code === 130
        ? resolve()
        : reject(new CliError(`${program} завершилась с кодом ${code}`)),
    );
  });
}
