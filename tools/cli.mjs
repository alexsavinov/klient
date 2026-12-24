// Разбор аргументов, справка и запуск команд. Сами команды лежат в commands/, по файлу на команду.
import { parseArgs } from 'node:util';
import { commands } from './commands/index.mjs';
import { bold, CliError, columns, dim, red } from './lib/ui.mjs';

const HELP = { type: 'boolean', short: 'h', help: 'показать эту подсказку' };

function overview() {
  const groups = Map.groupBy(commands, c => c.group);
  console.log(`${bold('./klient')} <команда> [параметры]\n`);
  for (const [group, list] of groups) {
    console.log(bold(group));
    console.log(`${columns(list.map(c => [c.name, c.summary]))}\n`);
  }
  console.log(dim('Подробно о команде: ./klient help <команда>'));
}

function usage(command) {
  console.log(`${bold(`./klient ${command.name}`)} ${command.args ?? ''}\n\n${command.summary}`);
  if (command.details) console.log(`\n${command.details}`);
  const options = Object.entries({ ...command.options, help: HELP }).map(([name, o]) => {
    const value = o.type === 'string' ? ` <${o.value ?? 'значение'}>` : '';
    return [`${o.short ? `-${o.short}, ` : '    '}--${name}${value}`, o.help];
  });
  console.log(`\n${bold('Параметры')}\n${columns(options)}`);
  if (command.examples) console.log(`\n${bold('Примеры')}\n${command.examples.map(e => `  ./klient ${e}`).join('\n')}`);
}

function find(name) {
  const command = commands.find(c => c.name === name);
  if (command) return command;
  const similar = commands.filter(c => c.name.startsWith(name.slice(0, 2))).map(c => c.name);
  throw new CliError(
    `Нет команды «${name}».${similar.length ? ` Похожие: ${similar.join(', ')}.` : ''}`,
    'Список команд: ./klient help',
  );
}

function parse(command, argv) {
  const options = Object.fromEntries(
    Object.entries({ ...command.options, help: HELP }).map(([name, { type, short }]) => [
      name,
      short ? { type, short } : { type },
    ]),
  );
  try {
    const { values, positionals } = parseArgs({ args: argv, options, allowPositionals: true });
    if (positionals.length > (command.maxArgs ?? 0))
      throw new Error(`лишний аргумент «${positionals[command.maxArgs ?? 0]}»`);
    return { args: positionals, opts: values };
  } catch (e) {
    const unknown = e.code === 'ERR_PARSE_ARGS_UNKNOWN_OPTION' && /'(.+?)'/.exec(e.message)?.[1];
    throw new CliError(unknown ? `Нет параметра ${unknown}` : e.message, `Подсказка: ./klient help ${command.name}`);
  }
}

async function main([name, ...argv]) {
  if (!name || name === 'help' || name === '--help' || name === '-h')
    return argv[0] ? usage(find(argv[0])) : overview();
  const command = find(name);
  const { args, opts } = parse(command, argv);
  if (opts.help) return usage(command);
  await command.run({ args, opts });
}

main(process.argv.slice(2)).catch(e => {
  if (e instanceof CliError) {
    console.error(`${red('✗')} ${e.message}`);
    if (e.hint) console.error(dim(e.hint));
  } else {
    console.error(e);
  }
  process.exitCode = 1;
});
