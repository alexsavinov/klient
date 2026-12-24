from argparse import Namespace

from tools.command import Command
from tools.lib.project import verify
from tools.lib.ui import ok


def run(_args: list[str], _opts: Namespace) -> None:
    verify()
    ok("типы и стиль в порядке")


command = Command(
    name="check",
    group="Проверка",
    summary="типы, форматирование и границы каталогов за пару секунд, без браузера",
    details="Перед каждым коммитом git сам запускает эту проверку и юнит-тесты. "
    "Исправить форматирование: ./klient lint --fix",
    examples=["check"],
    run=run,
)
