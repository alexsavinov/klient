import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { git } from '../../lib/git.mjs';
import { capture, ROOT } from '../../lib/run.mjs';
import { CliError, info, ok } from '../../lib/ui.mjs';

const SRC = join(ROOT, 'src');
const IMPORT = /(\bfrom\s+|\bimport\s*\(?\s*)(['"])((?:\.{1,2}|@)\/[^'"]+)\2/g;
const isFile = path => existsSync(path) && statSync(path).isFile();
const inside = (dir, path) => !relative(dir, path).startsWith('..');

function resolveImport(spec, fromFile) {
  const base = spec.startsWith('@/') ? join(SRC, spec.slice(2)) : resolve(dirname(fromFile), spec);
  return ['', '.ts', '.tsx', '/index.ts'].map(end => base + end).find(isFile);
}

/** Внутри своего каталога путь короткий (./), в src за его пределы через @/, в остальных местах обычный относительный. */
function importPath(fromFile, target, oldSpec) {
  let path = relative(dirname(fromFile), target);
  if (path.startsWith('..') && inside(SRC, fromFile)) path = `@/${relative(SRC, target)}`;
  else if (!path.startsWith('.')) path = `./${path}`;
  return /\.\w+$/.test(oldSpec) ? path : path.replace(/(\/index)?\.tsx?$/, '');
}

function plan(args) {
  const to = args.at(-1);
  const sources = args.slice(0, -1);
  const intoDir = to.endsWith('/') || sources.length > 1;
  return new Map(
    sources.map(source => {
      const from = resolve(ROOT, source);
      const target = intoDir ? resolve(ROOT, to, basename(source)) : resolve(ROOT, to);
      if (!isFile(from)) throw new CliError(`${source}: нет такого файла`);
      if (existsSync(target)) throw new CliError(`${relative(ROOT, target)}: уже существует`);
      if (![from, target].every(path => inside(dirname(resolve(ROOT)), path)))
        throw new CliError('Путь ведёт за пределы проекта');
      return [from, target];
    }),
  );
}

export default {
  name: 'move',
  group: 'Код',
  summary: 'перенести или переименовать файлы и поправить импорты',
  args: '<файл...> <куда>',
  maxArgs: 50,
  details:
    'Пути считаются от папки app. Если файлов несколько или путь кончается на /, последний аргумент это каталог.\nСуществующие файлы не перезаписывает.',
  examples: ['move src/utils.ts src/shared/dates.ts', 'move src/a.ts src/b.ts src/shared/'],
  run({ args }) {
    if (args.length < 2)
      throw new CliError('Нужно указать, что и куда переносить', 'Пример: ./klient move src/a.ts src/shared/');
    const moves = plan(args);
    const code = git('ls-files', '--cached', '--others', '--exclude-standard')
      .split('\n')
      .filter(path => /\.(ts|tsx|mjs)$/.test(path))
      .map(path => join(ROOT, path))
      .filter(isFile);

    // Куда ведут импорты, выясняем до переноса, пока файлы на старых местах.
    const edits = code.map(file => {
      const newFile = moves.get(file) ?? file;
      const text = readFileSync(file, 'utf8');
      const updated = text.replace(IMPORT, (whole, start, quote, spec) => {
        const target = resolveImport(spec, file);
        if (!target || (!moves.has(file) && !moves.has(target))) return whole;
        return start + quote + importPath(newFile, moves.get(target) ?? target, spec) + quote;
      });
      return { newFile, updated, changed: updated !== text };
    });

    for (const [from, target] of moves) {
      mkdirSync(dirname(target), { recursive: true });
      const tracked = capture('git', ['ls-files', '--error-unmatch', '--', from], { allowFail: true }) !== null;
      if (tracked) git('mv', from, target);
      else renameSync(from, target);
      ok(`${relative(ROOT, from)} → ${relative(ROOT, target)}`);
    }
    const changed = edits.filter(e => e.changed);
    for (const { newFile, updated } of changed) writeFileSync(newFile, updated);
    info(`Импорты поправлены в файлах: ${changed.length}`);
  },
};
