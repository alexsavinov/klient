from argparse import Namespace

from tools.command import Command, Option
from tools.lib.git import PRIVATE_EMAIL, git, repo
from tools.lib.run import ROOT, capture, live, node_bin, quiet, try_capture
from tools.lib.ui import ok


def run(_args: list[str], opts: Namespace) -> None:
    quiet("npm", "install", "--no-fund", "--no-audit")
    ok("зависимости установлены")

    for file in ("klient", "tools/hooks/commit-msg", "tools/hooks/pre-commit"):
        (ROOT / file).chmod(0o755)
    git("config", "--local", "core.hooksPath", "tools/hooks")
    ok("git отклонит коммит с ошибками стиля или со сведениями об авторстве ИИ")

    if not (try_capture("git", "config", "--local", "user.email") or "").endswith(PRIVATE_EMAIL):
        owner = repo().owner
        user_id = capture("gh", "api", f"users/{owner}", "--jq", ".id")
        git("config", "--local", "user.name", owner)
        git("config", "--local", "user.email", f"{user_id}+{owner}{PRIVATE_EMAIL}")
    ok("личная почта в коммиты не попадёт")

    if opts.browsers:
        live(node_bin("playwright"), "install", "webkit", "chromium")
        ok("браузеры для тестов установлены")


command = Command(
    name="setup",
    group="Разработка",
    summary="подготовить проект: зависимости, защита коммитов, почта для git",
    details="Запускать после клонирования и после изменения package.json. Повторный запуск безопасен.",
    options=[Option("browsers", "скачать браузеры для тестов (несколько сотен МБ)")],
    examples=["setup", "setup --browsers"],
    run=run,
)
