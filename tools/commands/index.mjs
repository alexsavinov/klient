// Реестр команд. Порядок здесь — порядок в справке. Новая команда: файл рядом и строка в списке.

import check from './check/check.mjs';
import lint from './check/lint.mjs';
import test from './check/test.mjs';
import commit from './code/commit.mjs';
import diff from './code/diff.mjs';
import log from './code/log.mjs';
import move from './code/move.mjs';
import push from './code/push.mjs';
import remove from './code/remove.mjs';
import status from './code/status.mjs';
import add from './dev/add.mjs';
import build from './dev/build.mjs';
import clean from './dev/clean.mjs';
import dev from './dev/dev.mjs';
import preview from './dev/preview.mjs';
import setup from './dev/setup.mjs';
import deploy from './publish/deploy.mjs';
import release from './publish/release.mjs';
import site from './publish/site.mjs';
import version from './publish/version.mjs';

export const commands = [
  setup,
  add,
  dev,
  build,
  preview,
  clean,
  check,
  lint,
  test,
  status,
  diff,
  log,
  commit,
  push,
  move,
  remove,
  version,
  release,
  deploy,
  site,
];
