import re
from argparse import Namespace

from tools.command import Command
from tools.lib.pages import live_version
from tools.lib.project import local_version
from tools.lib.run import capture
from tools.lib.ui import CliError, columns, ok


def check_level(level: str) -> None:
    if level not in ("patch", "minor", "major") and not re.fullmatch(r"\d+\.\d+\.\d+", level):
        raise CliError(f"Непонятная версия «{level}»", "Нужно patch, minor, major или номер вида 1.2.3")


def bump(level: str) -> str:
    """Меняет версию в package.json и package-lock.json, без коммита и тега."""
    capture("npm", "version", level, "--no-git-tag-version")
    return local_version()


def run(args: list[str], _opts: Namespace) -> None:
    before = local_version()
    if not args:
        print(columns([("в коде", before), ("на сайте", live_version() or "неизвестна")]))
        return
    check_level(args[0])
    ok(f"{before} → {bump(args[0])}")


command = Command(
    name="version",
    group="Публикация",
    summary="показать или поднять версию приложения",
    args="[patch|minor|major|1.2.3]",
    max_args=1,
    details="patch: исправления (0.4.0 → 0.4.1)\n"
    "minor: новые функции (0.4.0 → 0.5.0)\n"
    "major: большие перемены (0.4.0 → 1.0.0)",
    examples=["version", "version minor"],
    run=run,
)
