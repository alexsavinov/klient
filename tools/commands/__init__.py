"""Реестр команд. Порядок здесь — порядок в справке. Новая команда: файл рядом и строка в списке."""

from tools.commands.check import check, lint, test
from tools.commands.code import commit, diff, log, move, push, remove, status
from tools.commands.dev import add, build, clean, dev, preview, setup
from tools.commands.publish import deploy, release, site, version

COMMANDS = [
    module.command
    for module in (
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
    )
]
