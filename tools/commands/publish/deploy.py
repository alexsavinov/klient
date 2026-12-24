from argparse import Namespace

from tools.command import Command, Option
from tools.commands.check.test import run_tests
from tools.lib import pages, project
from tools.lib.git import changes, require_main, require_private_email, unpushed
from tools.lib.ui import CliError, info, ok


def publish() -> None:
    """Собирает, публикует и сверяет сайт. Вызывающий отвечает за тесты и чистую рабочую папку."""
    version = project.local_version()
    project.build()
    pages.fetch_published()
    commit = pages.publish_dist(version)
    ok("сборка отправлена в gh-pages, жду GitHub")
    pages.wait_for_pages(commit)
    total = pages.verify_site()
    ok(f"версия {version} на сайте, совпадают все файлы ({total}): {pages.site_url()}")


def run(_args: list[str], opts: Namespace) -> None:
    version = project.local_version()
    require_main()
    require_private_email()
    if changes():
        raise CliError("Есть незакоммиченные изменения", 'Сохранить: ./klient commit "…"')
    if unpushed():
        raise CliError("Есть неотправленные коммиты", "Отправить: ./klient push")
    if not opts.same_version and pages.live_version() == version:
        raise CliError(
            f"Версия {version} уже на сайте", "Поднять: ./klient version patch, или разрешить: --same-version"
        )
    project.verify()
    if not opts.skip_tests:
        run_tests()
    if opts.dry_run:
        info(f"Пробный запуск: версия {version} готова, ничего не опубликовано")
    else:
        publish()


command = Command(
    name="deploy",
    group="Публикация",
    summary="опубликовать уже закоммиченную версию на сайте",
    details="Перед публикацией проверит: ветка main, всё закоммичено и отправлено, версия новая, тесты проходят.\n"
    "После публикации дождётся GitHub и сверит каждый файл на сайте.",
    options=[
        Option("skip-tests", "не запускать тесты"),
        Option("same-version", "разрешить публикацию с тем же номером версии"),
        Option("dry-run", "только проверки, без публикации", short="n"),
    ],
    examples=["deploy --dry-run", "deploy", "deploy --same-version"],
    run=run,
)
