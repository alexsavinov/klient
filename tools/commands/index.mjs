// Реестр команд. Порядок здесь — порядок в справке. Новая команда: файл рядом и строка в списке.
import build from './build.mjs';
import check from './check.mjs';
import clean from './clean.mjs';
import commit from './commit.mjs';
import deploy from './deploy.mjs';
import dev from './dev.mjs';
import diff from './diff.mjs';
import log from './log.mjs';
import preview from './preview.mjs';
import push from './push.mjs';
import release from './release.mjs';
import remove from './remove.mjs';
import scrub from './scrub.mjs';
import setup from './setup.mjs';
import site from './site.mjs';
import status from './status.mjs';
import test from './test.mjs';
import version from './version.mjs';

export const commands = [
  setup, dev, build, preview, clean,
  check, test,
  status, diff, log, commit, push, remove, scrub,
  version, release, deploy, site,
];
