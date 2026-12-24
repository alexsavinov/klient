"""Разбор аргументов, справка и запуск команд. Сами команды лежат в commands/, по файлу на команду."""

import sys
from argparse import ArgumentError, ArgumentParser, Namespace
from itertools import groupby

from tools.command import Command, Option
from tools.commands import COMMANDS
from tools.lib.ui import CliError, bold, columns, dim, red

HELP = Option("help", "показать эту подсказку", short="h")


def overview() -> None:
    print(f"{bold('./klient')} <команда> [параметры]\n")
    for group, commands in groupby(COMMANDS, key=lambda c: c.group):
        print(bold(group))
        print(columns([(c.name, c.summary) for c in commands]) + "\n")
    print(dim("Подробно о команде: ./klient help <команда>"))


def usage(command: Command) -> None:
    print(f"{bold(f'./klient {command.name}')} {command.args}\n\n{command.summary}")
    if command.details:
        print(f"\n{command.details}")
    rows = []
    for option in [*command.options, HELP]:
        short = f"-{option.short}, " if option.short else "    "
        value = f" <{option.value}>" if option.value else ""
        rows.append((f"{short}--{option.name}{value}", option.help))
    print(f"\n{bold('Параметры')}\n{columns(rows)}")
    if command.examples:
        print(f"\n{bold('Примеры')}\n" + "\n".join(f"  ./klient {e}" for e in command.examples))


def find(name: str) -> Command:
    for command in COMMANDS:
        if command.name == name:
            return command
    similar = [c.name for c in COMMANDS if c.name.startswith(name[:2])]
    raise CliError(
        f"Нет команды «{name}»." + (f" Похожие: {', '.join(similar)}." if similar else ""),
        "Список команд: ./klient help",
    )


def parse(command: Command, argv: list[str]) -> tuple[list[str], Namespace]:
    parser = ArgumentParser(add_help=False, allow_abbrev=False, exit_on_error=False)
    for option in [*command.options, HELP]:
        flags = [f"--{option.name}", *([f"-{option.short}"] if option.short else [])]
        if option.value:
            parser.add_argument(*flags)
        else:
            parser.add_argument(*flags, action="store_true")
    parser.add_argument("args", nargs="*")
    hint = f"Подсказка: ./klient help {command.name}"
    try:
        opts, extra = parser.parse_known_intermixed_args(argv)
    except ArgumentError as e:
        raise CliError(f"Неверный параметр {e.argument_name}: нужно значение или оно лишнее", hint) from e
    if extra:
        raise CliError(f"Нет параметра {extra[0]}", hint)
    if len(opts.args) > command.max_args and not opts.help:
        raise CliError(f"Лишний аргумент «{opts.args[command.max_args]}»", hint)
    return opts.args, opts


def dispatch(argv: list[str]) -> None:
    if not argv or argv[0] in ("help", "--help", "-h"):
        return usage(find(argv[1])) if len(argv) > 1 else overview()
    command = find(argv[0])
    args, opts = parse(command, argv[1:])
    return usage(command) if opts.help else command.run(args, opts)


def main(argv: list[str]) -> int:
    # Строки видны сразу и по порядку, даже если вывод идёт в файл.
    sys.stdout.reconfigure(line_buffering=True)
    try:
        dispatch(argv)
    except CliError as e:
        print(f"{red('✗')} {e}", file=sys.stderr)
        if e.hint:
            print(dim(e.hint), file=sys.stderr)
        return 1
    except KeyboardInterrupt:
        return 130
    return 0
