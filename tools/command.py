"""Описание команды: из него строятся и разбор аргументов, и справка."""

from argparse import Namespace
from collections.abc import Callable
from dataclasses import dataclass, field


@dataclass(frozen=True)
class Option:
    name: str
    help: str
    short: str = ""
    value: str = ""
    """Подсказка о значении. Пусто: параметр-переключатель, без значения."""


@dataclass(frozen=True)
class Command:
    name: str
    group: str
    summary: str
    run: Callable[[list[str], Namespace], None]
    args: str = ""
    max_args: int = 0
    details: str = ""
    options: list[Option] = field(default_factory=list)
    examples: list[str] = field(default_factory=list)
