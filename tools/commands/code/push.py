from argparse import Namespace

from tools.command import Command, Option
from tools.lib.git import branch, push, unpushed
from tools.lib.ui import info, ok


def run(_args: list[str], opts: Namespace) -> None:
    commits = unpushed()
    if not commits:
        return info("Отправлять нечего")
    print("\n".join(f"  {commit}" for commit in commits))
    if opts.dry_run:
        return info("Пробный запуск: ничего не отправлено")
    push()
    return ok(f"отправлено в {branch()}")


command = Command(
    name="push",
    group="Код",
    summary="отправить готовые коммиты на GitHub",
    details="Сайт от этого не меняется: для него release или deploy. Историю на GitHub никогда не перезаписывает.",
    options=[Option("dry-run", "показать, что уйдёт, и ничего не отправлять", short="n")],
    examples=["push", "push --dry-run"],
    run=run,
)
