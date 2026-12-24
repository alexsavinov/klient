from argparse import Namespace

from tools.command import Command, Option
from tools.lib.run import live, node_bin


def run(_args: list[str], opts: Namespace) -> None:
    live(node_bin("vite"), "--port", opts.port or "5173", "--strictPort", *(["--open"] if opts.open else []))


command = Command(
    name="dev",
    group="Разработка",
    summary="запустить приложение с мгновенным обновлением при правках",
    details="Работает до Ctrl+C. Установка на экран «Домой» и работа без интернета здесь не проверяются: "
    "для них preview.",
    options=[
        Option("port", "порт, по умолчанию 5173", short="p", value="номер"),
        Option("open", "сразу открыть в браузере", short="o"),
    ],
    examples=["dev", "dev --port 3000 --open"],
    run=run,
)
