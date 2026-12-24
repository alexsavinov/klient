from argparse import Namespace

from tools.command import Command, Option
from tools.lib import project


def run(_args: list[str], opts: Namespace) -> None:
    project.lint(fix=opts.fix)


command = Command(
    name="lint",
    group="Проверка",
    summary="проверить форматирование, частые ошибки и границы каталогов",
    details="Правила: biome.json для приложения, ruff.toml для Python. Коммит с нарушениями git отклонит.",
    options=[Option("fix", "отформатировать код и исправить то, что можно без риска", short="f")],
    examples=["lint", "lint --fix"],
    run=run,
)
