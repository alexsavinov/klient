from argparse import Namespace

from tools.command import Command, Option
from tools.lib.attribution import find_attribution
from tools.lib.git import branch, changes, git, push, require_private_email
from tools.lib.ui import CliError, info, ok


def check_message(message: str) -> None:
    if not message.strip():
        raise CliError("Нужно сообщение коммита", 'Пример: ./klient commit "Add PIN code"')
    found = find_attribution(message)
    if found:
        raise CliError(f"В сообщении есть «{found}»: сведения об авторстве ИИ в коммитах запрещены")


def commit_all(message: str, body: str = "") -> str:
    """Коммитит все изменения. Возвращает короткий хеш."""
    require_private_email()
    git("add", "-A")
    git("commit", "-q", "-m", message, *(["-m", body] if body else []))
    return git("rev-parse", "--short", "HEAD")


def run(args: list[str], opts: Namespace) -> None:
    message = args[0] if args else ""
    check_message(message)
    if opts.body:
        check_message(opts.body)
    files = changes()
    if not files:
        raise CliError("Изменений нет")
    print("\n".join(f"  {file}" for file in files))
    if opts.dry_run:
        return info("Пробный запуск: ничего не сохранено")
    ok(f"коммит {commit_all(message, opts.body or '')}")
    if opts.push:
        push()
        ok(f"отправлено в {branch()}")
    return None


command = Command(
    name="commit",
    group="Код",
    summary="сохранить все изменения в git",
    args='"<сообщение>"',
    max_args=1,
    details="Отклоняет код с ошибками типов и стиля, сообщения со сведениями об авторстве ИИ "
    "и коммиты с личной почтой.\nИсправить форматирование: ./klient lint --fix",
    options=[
        Option("body", "подробное описание под заголовком", short="b", value="текст"),
        Option("push", "сразу отправить на GitHub", short="p"),
        Option("dry-run", "показать, что войдёт, и ничего не делать", short="n"),
    ],
    examples=['commit "Add PIN code"', 'commit "Fix photo rotation" --push', 'commit "Add PIN code" --dry-run'],
    run=run,
)
