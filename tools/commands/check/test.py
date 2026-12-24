import re
from argparse import Namespace

from tools.command import Command, Option
from tools.lib.project import build
from tools.lib.run import live, node_bin, quiet
from tools.lib.ui import CliError, info, ok

_VITEST = ["--config", "tests/vitest.config.ts"]
_PLAYWRIGHT = ["test", "--config", "tests/playwright.config.ts"]
_DATE = "24.12.2026"


def _run_unit(filters: list[str]) -> None:
    output = quiet(node_bin("vitest"), "run", *_VITEST, *filters, lines=80, timeout=60)
    summary = re.search(r"Tests\s+(.+)", output)
    ok(f"юнит-тесты: {summary[1] if summary else 'прошли'}")


def _build_for_e2e() -> None:
    """Две версии приложения: вторая нужна, чтобы проверить обновление. По очереди, вместе Vite не разрешает."""
    build(".out/site/current", version="1.0.0", date=_DATE)
    build(".out/site/next", version="2.0.0", date=_DATE)


def _run_e2e(args: list[str]) -> None:
    try:
        output = quiet(node_bin("playwright"), *_PLAYWRIGHT, *args, lines=80, timeout=300)
    except CliError as e:
        raise CliError(
            str(e),
            "Повторить только упавшие: ./klient test e2e --failed. Разбор по шагам: ./klient test e2e --report",
        ) from e
    ok(f"сценарии: {', '.join(re.findall(r'\d+ (?:passed|skipped).*', output)) or 'прошли'}")


def run_tests() -> None:
    """Всё подряд: сначала быстрые тесты, чтобы не ждать браузеров, если ошибка простая."""
    _run_unit([])
    _build_for_e2e()
    _run_e2e([])


def _unit(filters: list[str], opts: Namespace) -> None:
    if opts.watch:
        live(node_bin("vitest"), *_VITEST, *filters)
    elif opts.coverage:
        live(node_bin("vitest"), "run", *_VITEST, "--coverage", *filters)
    else:
        _run_unit(filters)


def _e2e(filters: list[str], opts: Namespace) -> None:
    if opts.report:
        return live(node_bin("playwright"), "show-report", ".out/report")
    if not opts.no_build:
        _build_for_e2e()
    args = [
        *filters,
        *(["--project", opts.browser] if opts.browser else []),
        *(["--last-failed"] if opts.failed else []),
        *(["--update-snapshots"] if opts.update_screens else []),
    ]
    if opts.ui:
        return live(node_bin("playwright"), *_PLAYWRIGHT, *args, "--ui")
    _run_e2e(args)
    if opts.update_screens:
        info("Эталонные снимки обновлены: tests/e2e/screens. Просмотри их перед коммитом")
    return None


_KINDS = {"unit": _unit, "e2e": _e2e}


def run(args: list[str], opts: Namespace) -> None:
    if not args:
        if any(value for name, value in vars(opts).items() if name != "args"):
            raise CliError("Параметрам нужен вид тестов", "Например: ./klient test e2e --failed")
        return run_tests()
    kind, *filters = args
    if kind not in _KINDS:
        raise CliError(f"Нет тестов «{kind}»", "Есть: unit, e2e")
    return _KINDS[kind](filters, opts)


command = Command(
    name="test",
    group="Проверка",
    summary="юнит-тесты и сценарии в браузерах",
    args="[unit|e2e] [часть имени файла...]",
    max_args=20,
    details="Без аргументов запускает всё.\n"
    "unit: логика, база и отдельные компоненты, пара секунд, без браузера.\n"
    "e2e: сценарии человека в движках Safari и Chrome.",
    options=[
        Option("watch", "unit: перезапускать при каждой правке", short="w"),
        Option("coverage", "unit: показать, какой код не покрыт тестами"),
        Option("browser", "e2e: только в одном браузере", short="b", value="safari|chrome"),
        Option("failed", "e2e: только упавшие в прошлый раз"),
        Option("ui", "e2e: окно, где сценарий виден по шагам"),
        Option("report", "e2e: открыть отчёт о прошлом запуске"),
        Option("update-screens", "e2e: принять нынешний вид экранов за эталон"),
        Option("no-build", "e2e: взять прошлую тестовую сборку"),
    ],
    examples=["test", "test unit --watch", "test unit archive", "test e2e backup -b safari", "test e2e --failed"],
    run=run,
)
