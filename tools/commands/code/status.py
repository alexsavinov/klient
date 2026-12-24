from argparse import Namespace

from tools.command import Command, Option
from tools.lib.git import branch, changes, unpushed
from tools.lib.pages import live_version, pages_build, site_url
from tools.lib.project import local_version
from tools.lib.ui import columns


def run(_args: list[str], opts: Namespace) -> None:
    changed, ahead = changes(), unpushed()
    rows = [
        ("ветка", branch()),
        ("изменено файлов", str(len(changed))),
        ("не отправлено коммитов", str(len(ahead))),
        ("версия в коде", local_version()),
    ]
    if not opts.offline:
        build = pages_build()
        rows += [
            ("версия на сайте", live_version() or "неизвестна"),
            ("сборка Pages", build["status"] if build else "неизвестна"),
            ("сайт", site_url()),
        ]
    print(columns(rows))
    for title, lines in (("Изменения", changed), ("Не отправлено", ahead)):
        if lines:
            print(f"\n{title}:\n" + "\n".join(f"  {line}" for line in lines))


command = Command(
    name="status",
    group="Код",
    summary="что изменено, что не отправлено, какая версия на сайте",
    options=[Option("offline", "не обращаться к сайту и GitHub")],
    examples=["status", "status --offline"],
    run=run,
)
