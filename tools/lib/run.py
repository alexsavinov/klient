"""Запуск внешних программ. Всегда без оболочки, поэтому аргументы нельзя истолковать как команды."""

import os
import signal
import subprocess
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from tools.lib.ui import CliError

ROOT = Path(__file__).resolve().parents[2]
DIST = ROOT / "dist"
OUT = ROOT / ".out"

type Env = dict[str, str]


def node_bin(name: str) -> str:
    """Программа из зависимостей приложения: сборщик, проверка типов, тесты."""
    return str(ROOT / "node_modules" / ".bin" / name)


def together(*tasks: Callable[[], object]) -> None:
    """Выполняет задачи одновременно и ждёт все. Ошибку показывает первую по порядку."""
    with ThreadPoolExecutor() as pool:
        for future in [pool.submit(task) for task in tasks]:
            future.result()


def _tail(text: str, lines: int = 25) -> str:
    return "\n".join(text.strip().split("\n")[-lines:])


def _start(program: str, args: list[str], env: Env | None = None, **options) -> subprocess.Popen:
    try:
        return subprocess.Popen([program, *args], cwd=ROOT, env={**os.environ, **(env or {})}, **options)
    except FileNotFoundError as e:
        hint = "Установите зависимости: ./klient setup" if "node_modules" in program else ""
        raise CliError(f"Не найдена программа {program}", hint) from e


def capture(program: str, *args: str, env: Env | None = None) -> str:
    """Возвращает вывод программы."""
    pipe = subprocess.PIPE
    process = _start(program, list(args), env, stdin=subprocess.DEVNULL, stdout=pipe, stderr=pipe)
    out, err = (data.decode(errors="replace") for data in process.communicate())
    if process.returncode:
        raise CliError(f"{program} {' '.join(args[:2])}: {_tail(err or out)}")
    return out.rstrip()


def try_capture(program: str, *args: str) -> str | None:
    """То же, но вместо ошибки None."""
    try:
        return capture(program, *args)
    except CliError:
        return None


def quiet(program: str, *args: str, env: Env | None = None, timeout: int | None = None, lines: int = 25) -> str:
    """Молча ждёт завершения, вывод показывает только при ошибке."""
    # Своя группа процессов: браузеры и сборщики останавливаются вместе с программой, которая их запустила.
    process = _start(
        program,
        list(args),
        env,
        stdin=subprocess.DEVNULL,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        start_new_session=True,
    )
    late = ""
    try:
        data, _ = process.communicate(timeout=timeout)
    except subprocess.TimeoutExpired:
        os.killpg(process.pid, signal.SIGKILL)
        data, _ = process.communicate()
        late = f"Не уложилось в {timeout} с.\n"
    except KeyboardInterrupt:
        os.killpg(process.pid, signal.SIGTERM)
        raise
    output = data.decode(errors="replace")
    if late or process.returncode:
        raise CliError(late + _tail(output, lines))
    return output


def live(program: str, *args: str) -> None:
    """Передаёт программе терминал: для серверов и долгих установок. Ctrl+C — обычное завершение."""
    process = _start(program, list(args))
    try:
        code = process.wait()
    except KeyboardInterrupt:
        process.wait()
        return
    if code not in (0, 130, -signal.SIGINT):
        raise CliError(f"{Path(program).name} завершилась с кодом {code}")
