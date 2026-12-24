from argparse import Namespace

from tools.command import Command, Option
from tools.lib import project
from tools.lib.run import DIST, live, node_bin


def run(_args: list[str], opts: Namespace) -> None:
    if opts.build or not (DIST / "index.html").exists():
        project.build()
    live(node_bin("vite"), "preview", "--port", opts.port or "4173", "--strictPort")


command = Command(
    name="preview",
    group="Разработка",
    summary="открыть собранное приложение, как оно будет на сайте",
    details="Работает до Ctrl+C. Если сборки ещё нет, сначала соберёт.",
    options=[
        Option("port", "порт, по умолчанию 4173", short="p", value="номер"),
        Option("build", "пересобрать перед запуском", short="b"),
    ],
    examples=["preview", "preview --build"],
    run=run,
)
