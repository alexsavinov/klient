"""Версия, проверка и сборка приложения."""

import json

from tools.lib.run import ROOT, live, node_bin, quiet, together

_BIOME = ["check", "--error-on-warnings", "--max-diagnostics=100"]
_RUFF = "ruff@0.17.8"
_PYTHON = ["klient", "tools"]


def local_version() -> str:
    return json.loads((ROOT / "package.json").read_text())["version"]


def typecheck() -> None:
    """Приложение и тесты проверяются отдельно: коду для телефона возможности Node недоступны."""
    together(lambda: quiet(node_bin("tsc")), lambda: quiet(node_bin("tsc"), "-p", "tests"))


def lint(fix: bool = False) -> None:
    """Стиль, ошибки и границы каталогов: Biome для приложения, Ruff для Python."""
    if fix:
        live("uvx", "-q", _RUFF, "check", "--fix", *_PYTHON)
        live("uvx", "-q", _RUFF, "format", *_PYTHON)
        live(node_bin("biome"), *_BIOME, "--write")
    else:
        live("uvx", "-q", _RUFF, "check", *_PYTHON)
        live("uvx", "-q", _RUFF, "format", "--check", *_PYTHON)
        live(node_bin("biome"), *_BIOME)


def verify() -> None:
    """Всё, что проверяется без браузера. Обязательно перед каждой публикацией."""
    together(
        typecheck,
        lambda: quiet(node_bin("biome"), *_BIOME),
        lambda: quiet("uvx", "-q", _RUFF, "check", *_PYTHON),
        lambda: quiet("uvx", "-q", _RUFF, "format", "--check", *_PYTHON),
    )


def build(out_dir: str = "dist", version: str = "", date: str = "") -> None:
    """version и date подменяют номер и дату версии: тестам нужны две разные сборки с постоянной датой."""
    env = {"KLIENT_VERSION": version, "KLIENT_DATE": date}
    quiet(
        node_bin("vite"),
        "build",
        "--outDir",
        out_dir,
        "--emptyOutDir",
        env={key: value for key, value in env.items() if value},
    )
