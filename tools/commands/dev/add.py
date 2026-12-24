import re
from argparse import Namespace

from tools.command import Command, Option
from tools.lib.run import quiet
from tools.lib.ui import CliError, ok

_PACKAGE = re.compile(r"(@[\w.-]+/)?\w[\w.-]*(@[\w.^~-]+)?")


def run(args: list[str], opts: Namespace) -> None:
    if not args:
        raise CliError("Не указан пакет", "Пример: ./klient add konva")
    for name in args:
        if not _PACKAGE.fullmatch(name):
            raise CliError(f"«{name}» не похоже на имя пакета")
    quiet("npm", "install", "--no-fund", "--no-audit", "--save-dev" if opts.dev else "--save", *args)
    ok(f"добавлено: {', '.join(args)}")


command = Command(
    name="add",
    group="Разработка",
    summary="добавить библиотеку в приложение",
    args="<пакет...>",
    max_args=20,
    details="Ставит последнюю версию и записывает её в package.json. Всё, что не попадает на телефон, ставить с --dev.",
    options=[Option("dev", "нужна только для разработки: сборка, тесты, проверки", short="d")],
    examples=["add konva", "add vitest --dev"],
    run=run,
)
