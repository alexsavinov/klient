from argparse import Namespace
from shutil import rmtree

from tools.command import Command
from tools.lib.run import DIST, OUT
from tools.lib.ui import ok


def run(_args: list[str], _opts: Namespace) -> None:
    for folder in (DIST, OUT):
        if folder.exists():
            rmtree(folder)
    ok("dist и .out удалены")


command = Command(
    name="clean",
    group="Разработка",
    summary="удалить сборку и результаты тестов (dist и .out)",
    details="Исходный код и зависимости не трогает.",
    examples=["clean"],
    run=run,
)
