"""Вывод в терминал и ошибки, понятные человеку."""

import os
import sys

_COLOR = sys.stdout.isatty() and not os.environ.get("NO_COLOR")


def _paint(code: int, text: str) -> str:
    return f"\x1b[{code}m{text}\x1b[0m" if _COLOR else text


def bold(text: str) -> str:
    return _paint(1, text)


def dim(text: str) -> str:
    return _paint(2, text)


def red(text: str) -> str:
    return _paint(31, text)


def green(text: str) -> str:
    return _paint(32, text)


class CliError(Exception):
    """Ожидаемая ошибка: печатается без стека, hint подсказывает, что делать дальше."""

    def __init__(self, message: str, hint: str = "") -> None:
        super().__init__(message)
        self.hint = hint


def ok(text: str) -> None:
    print(f"{green('✓')} {text}")


def info(text: str) -> None:
    print(dim(text))


def columns(rows: list[tuple[str, str]]) -> str:
    width = max(len(left) for left, _ in rows)
    return "\n".join(f"  {left:<{width}}  {right}" for left, right in rows)
