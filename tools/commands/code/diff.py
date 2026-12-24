from argparse import Namespace

from tools.command import Command, Option
from tools.lib.git import git


def run(args: list[str], opts: Namespace) -> None:
    paths = args or [".", ":(exclude)package-lock.json"]
    print(git("diff", "HEAD", *(["--stat"] if opts.stat else []), "--", *paths) or "Правок нет")


command = Command(
    name="diff",
    group="Код",
    summary="показать незакоммиченные правки",
    args="[файл...]",
    max_args=50,
    details="package-lock.json скрыт, если не назван явно. Новые файлы перечисляет status.",
    options=[Option("stat", "только список файлов и число строк", short="s")],
    examples=["diff", "diff --stat", "diff src/data/queries.ts"],
    run=run,
)
