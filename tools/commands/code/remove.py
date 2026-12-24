from argparse import Namespace

from tools.command import Command
from tools.lib.git import git, is_tracked
from tools.lib.ui import CliError, ok


def run(args: list[str], _opts: Namespace) -> None:
    if not args:
        raise CliError("Не указан файл", "Пример: ./klient remove src/old.ts")
    for file in args:
        if not is_tracked(file):
            raise CliError(f"{file}: нет в git, вернуть его не получится")
        if git("status", "--porcelain", "--", file):
            raise CliError(f"{file}: есть несохранённые правки")
    git("rm", "-q", "--", *args)
    ok(f"удалено: {', '.join(args)}")


command = Command(
    name="remove",
    group="Код",
    summary="удалить файлы, которые потом можно вернуть из git",
    args="<файл...>",
    max_args=50,
    details="Откажется, если файла нет в git или в нём есть несохранённые правки: такое удаление необратимо.",
    examples=["remove src/old.ts"],
    run=run,
)
