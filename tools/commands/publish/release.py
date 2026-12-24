from argparse import Namespace

from tools.command import Command, Option
from tools.commands.check.test import run_tests
from tools.commands.code.commit import check_message, commit_all
from tools.commands.publish.deploy import publish
from tools.commands.publish.version import bump, check_level
from tools.lib.git import push, require_main, require_private_email
from tools.lib.project import local_version, verify
from tools.lib.ui import info, ok


def run(args: list[str], opts: Namespace) -> None:
    level, message = [*args, "", ""][:2]
    check_level(level)
    check_message(message)
    require_main()
    require_private_email()
    verify()
    if not opts.skip_tests:
        run_tests()
    if opts.dry_run:
        return info(f"Пробный запуск: сейчас {local_version()}, ничего не изменено")
    ok(f"версия {bump(level)}")
    ok(f"коммит {commit_all(message)}")
    push()
    ok("отправлено в main")
    return publish()


command = Command(
    name="release",
    group="Публикация",
    summary="выпустить новую версию целиком, от тестов до сайта",
    args='<patch|minor|major|1.2.3> "<что изменилось>"',
    max_args=2,
    details="По порядку: тесты, новый номер версии, коммит, отправка на GitHub, публикация, сверка сайта.\n"
    "Если тесты не прошли, ничего не меняется.",
    options=[
        Option("skip-tests", "не запускать тесты"),
        Option("dry-run", "прогнать тесты и остановиться до изменений", short="n"),
    ],
    examples=['release patch "Fix photo rotation"', 'release minor "Add PIN code" --dry-run'],
    run=run,
)
