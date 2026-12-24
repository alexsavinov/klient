"""Git и адрес репозитория на GitHub."""

import re
from dataclasses import dataclass

from tools.lib.run import capture, try_capture
from tools.lib.ui import CliError

PRIVATE_EMAIL = "@users.noreply.github.com"


def git(*args: str, env: dict[str, str] | None = None) -> str:
    return capture("git", *args, env=env)


def branch() -> str:
    return git("rev-parse", "--abbrev-ref", "HEAD")


def changes() -> list[str]:
    return git("status", "--porcelain").splitlines()


def unpushed() -> list[str]:
    return (try_capture("git", "log", "--oneline", "@{upstream}..HEAD") or "").splitlines()


def is_tracked(path: str) -> bool:
    return try_capture("git", "ls-files", "--error-unmatch", "--", path) is not None


def push() -> None:
    git("push", "-q", "origin", branch())


def require_main() -> None:
    if branch() != "main":
        raise CliError(f"Сейчас ветка {branch()}, а публикация идёт только из main")


def require_private_email() -> None:
    """Репозиторий публичный: личная почта не должна попасть в коммит."""
    if not (try_capture("git", "config", "user.email") or "").endswith(PRIVATE_EMAIL):
        raise CliError("В git указана личная почта, а репозиторий публичный", "Исправить: ./klient setup")


@dataclass(frozen=True)
class Repo:
    owner: str
    name: str


def repo() -> Repo:
    match = re.search(r"github\.com[:/]([\w.-]+)/([\w.-]+?)(?:\.git)?$", git("remote", "get-url", "origin"))
    if not match:
        raise CliError("origin не похож на репозиторий GitHub")
    return Repo(*match.groups())
