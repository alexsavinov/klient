from argparse import Namespace

from tools.command import Command
from tools.lib import project
from tools.lib.ui import ok


def run(_args: list[str], _opts: Namespace) -> None:
    project.typecheck()
    project.build()
    ok(f"версия {project.local_version()} собрана в dist")


command = Command(
    name="build",
    group="Разработка",
    summary="проверить типы и собрать приложение в dist",
    examples=["build"],
    run=run,
)
