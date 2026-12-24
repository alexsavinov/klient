from argparse import Namespace

from tools.command import Command, Option
from tools.lib import pages
from tools.lib.ui import CliError, ok


def run(_args: list[str], opts: Namespace) -> None:
    pages.fetch_published()
    if opts.wait:
        pages.wait_for_pages(pages.published_commit())
        pages.verify_site()
    total, different = pages.compare_site()
    if different:
        raise CliError(
            f"Отличаются файлы: {', '.join(different)}", "Если публикация была только что: ./klient site --wait"
        )
    version = pages.live_version() or "неизвестна"
    ok(f"{pages.site_url()} совпадает с опубликованным, файлов: {total}, версия: {version}")


command = Command(
    name="site",
    group="Публикация",
    summary="проверить, что сайт отдаёт именно то, что опубликовано",
    options=[Option("wait", "дождаться, пока GitHub обновит сайт", short="w")],
    examples=["site", "site --wait"],
    run=run,
)
