import os
import re
from argparse import Namespace
from pathlib import Path

from tools.command import Command
from tools.lib.git import git, is_tracked
from tools.lib.run import ROOT
from tools.lib.ui import CliError, info, ok

_SRC = ROOT / "src"
_IMPORT = re.compile(r"""(\bfrom\s+|\bimport\s*\(?\s*)(['"])((?:\.{1,2}|@)/[^'"]+)\2""")


def _absolute(path: Path | str) -> Path:
    return Path(os.path.normpath(ROOT / path))


def _resolve_import(spec: str, from_file: Path) -> Path | None:
    base = _SRC / spec[2:] if spec.startswith("@/") else _absolute(from_file.parent / spec)
    for ending in ("", ".ts", ".tsx", "/index.ts"):
        candidate = Path(f"{base}{ending}")
        if candidate.is_file():
            return candidate
    return None


def _import_path(from_file: Path, target: Path, old_spec: str) -> str:
    """Внутри своего каталога путь короткий (./), в src из любого другого места через @/, иначе относительный."""
    path = os.path.relpath(target, from_file.parent)
    if path.startswith("..") and target.is_relative_to(_SRC):
        path = f"@/{target.relative_to(_SRC)}"
    elif not path.startswith("."):
        path = f"./{path}"
    return path if re.search(r"\.\w+$", old_spec) else re.sub(r"(/index)?\.tsx?$", "", path)


def _plan(args: list[str]) -> dict[Path, Path]:
    *sources, to = args
    into_folder = to.endswith("/") or len(sources) > 1
    moves = {}
    for source in sources:
        start = _absolute(source)
        target = _absolute(Path(to) / start.name if into_folder else to)
        if not start.is_file():
            raise CliError(f"{source}: нет такого файла")
        if not (start.is_relative_to(ROOT) and target.is_relative_to(ROOT)):
            raise CliError("Путь ведёт за пределы проекта")
        if target.exists() or target in moves.values():
            raise CliError(f"{target.relative_to(ROOT)}: уже существует")
        moves[start] = target
    return moves


def _updated_imports(moves: dict[Path, Path]) -> dict[Path, str]:
    """Файлы, в которых меняются импорты, на их новых местах. Считать до переноса, пока всё лежит по-старому."""
    listed = git("ls-files", "--cached", "--others", "--exclude-standard").splitlines()
    result = {}
    for file in (ROOT / path for path in listed if path.endswith((".ts", ".tsx"))):
        if not file.is_file():
            continue

        def fix(match: re.Match[str], file: Path = file) -> str:
            start, quote, spec = match.groups()
            target = _resolve_import(spec, file)
            if not target or (file not in moves and target not in moves):
                return match[0]
            return start + quote + _import_path(moves.get(file, file), moves.get(target, target), spec) + quote

        text = file.read_text(encoding="utf-8")
        updated = _IMPORT.sub(fix, text)
        if updated != text:
            result[moves.get(file, file)] = updated
    return result


def run(args: list[str], _opts: Namespace) -> None:
    if len(args) < 2:
        raise CliError("Нужно указать, что и куда переносить", "Пример: ./klient move src/a.ts src/shared/")
    moves = _plan(args)
    edits = _updated_imports(moves)
    for start, target in moves.items():
        target.parent.mkdir(parents=True, exist_ok=True)
        if is_tracked(str(start)):
            git("mv", str(start), str(target))
        else:
            start.rename(target)
        ok(f"{start.relative_to(ROOT)} → {target.relative_to(ROOT)}")
    for file, text in edits.items():
        file.write_text(text, encoding="utf-8")
    info(f"Импорты поправлены в файлах: {len(edits)}")


command = Command(
    name="move",
    group="Код",
    summary="перенести или переименовать файлы и поправить импорты",
    args="<файл...> <куда>",
    max_args=50,
    details="Пути считаются от папки app. Если файлов несколько или путь кончается на /, последний аргумент это "
    "каталог.\nИмпорты правит в TypeScript. Существующие файлы не перезаписывает.",
    examples=["move src/utils.ts src/shared/dates.ts", "move src/a.ts src/b.ts src/shared/"],
    run=run,
)
