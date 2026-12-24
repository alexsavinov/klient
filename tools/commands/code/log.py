import re
from argparse import Namespace

from tools.command import Command, Option
from tools.lib.git import git
from tools.lib.ui import CliError


def run(_args: list[str], opts: Namespace) -> None:
    count = opts.count or "10"
    if not re.fullmatch(r"[1-9][0-9]*", count):
        raise CliError(f"«{count}» не число")
    print(git("log", f"-{count}", "--date=format:%d.%m.%Y %H:%M", f"--format=%h  %ad  {'%B' if opts.full else '%s'}"))


command = Command(
    name="log",
    group="Код",
    summary="последние коммиты",
    options=[
        Option("count", "сколько показать, по умолчанию 10", short="n", value="число"),
        Option("full", "с полным текстом сообщений", short="f"),
    ],
    examples=["log", "log -n 3 --full"],
    run=run,
)
