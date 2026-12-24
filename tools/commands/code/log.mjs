import { git } from '../../lib/git.mjs';
import { CliError } from '../../lib/ui.mjs';

export default {
  name: 'log',
  group: 'Код',
  summary: 'последние коммиты',
  options: {
    count: { type: 'string', short: 'n', value: 'число', help: 'сколько показать, по умолчанию 10' },
    full: { type: 'boolean', short: 'f', help: 'с полным текстом сообщений' },
  },
  examples: ['log', 'log -n 3 --full'],
  run({ opts }) {
    const count = opts.count ?? '10';
    if (!/^[1-9]\d*$/.test(count)) throw new CliError(`«${count}» не число`);
    console.log(
      git('log', `-${count}`, '--date=format:%d.%m.%Y %H:%M', `--format=%h  %ad  ${opts.full ? '%B' : '%s'}`),
    );
  },
};
