"""GitHub Pages: сайт раздаётся из ветки gh-pages, в ней лежит только собранное приложение."""

import json
import re
import time
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha1
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import quote
from urllib.request import urlopen

from tools.lib.git import git, repo
from tools.lib.run import try_capture
from tools.lib.ui import CliError

_REF = "refs/remotes/origin/gh-pages"


def site_url() -> str:
    r = repo()
    return f"https://{r.owner}.github.io/{r.name}/"


def fetch_published() -> None:
    git("fetch", "-q", "origin", f"+refs/heads/gh-pages:{_REF}")


def published_commit() -> str:
    return git("rev-parse", _REF)


def _download(url: str, timeout: int) -> bytes | None:
    try:
        with urlopen(url, timeout=timeout) as response:  # noqa: S310 адрес всегда https, см. site_url
            return response.read()
    except OSError:
        return None


def live_version() -> str | None:
    """Версия на сайте или None, если сайт недоступен."""
    data = _download(f"{site_url()}version.json?t={time.time_ns()}", timeout=15)
    try:
        return json.loads(data)["version"] if data else None
    except (ValueError, KeyError):
        return None


def publish_dist(version: str) -> str:
    """Кладёт dist в ветку gh-pages отдельным индексом: рабочая папка и текущая ветка не меняются."""
    with TemporaryDirectory(prefix="klient-index-") as folder:
        env = {"GIT_INDEX_FILE": str(Path(folder) / "index")}
        git("--work-tree=dist", "add", "-A", "-f", ".", env=env)
        tree = git("write-tree", env=env)
    message = f"Deploy {version} ({git('rev-parse', 'HEAD')[:7]})"
    commit = git("commit-tree", tree, "-p", published_commit(), "-m", message)
    git("push", "-q", "origin", f"{commit}:refs/heads/gh-pages")
    git("update-ref", _REF, commit)
    return commit


def pages_build() -> dict | None:
    """Последняя сборка сайта на стороне GitHub: status, commit, error."""
    r = repo()
    data = try_capture("gh", "api", f"repos/{r.owner}/{r.name}/pages/builds/latest")
    return json.loads(data) if data else None


def wait_for_pages(commit: str, seconds: int = 180) -> None:
    deadline = time.monotonic() + seconds
    while time.monotonic() < deadline:
        build = pages_build()
        if build and build["commit"] == commit:
            if build["status"] == "built":
                return
            if build["status"] == "errored":
                reason = (build.get("error") or {}).get("message") or "причина не указана"
                raise CliError(f"GitHub Pages не собрал сайт: {reason}")
        time.sleep(5)
    raise CliError(f"GitHub Pages не обновился за {seconds} с", "Проверить позже: ./klient site --wait")


def compare_site() -> tuple[int, list[str]]:
    """Сравнивает каждый файл сайта с веткой gh-pages. Возвращает число файлов и список отличающихся."""
    tree = re.findall(r"^\d+ blob ([0-9a-f]+)\t(.+)$", git("ls-tree", "-r", _REF), re.MULTILINE)
    files = [(blob, path) for blob, path in tree if path != ".nojekyll"]
    base = site_url()

    def differs(file: tuple[str, str]) -> bool:
        blob, path = file
        data = _download(base + quote(path), timeout=20)
        # Так git считает хеш содержимого файла.
        return data is None or sha1(b"blob %d\0" % len(data) + data, usedforsecurity=False).hexdigest() != blob

    with ThreadPoolExecutor() as pool:
        results = list(pool.map(differs, files))
    return len(files), [path for (_, path), different in zip(files, results, strict=True) if different]


def verify_site(attempts: int = 6) -> int:
    """Сразу после публикации сеть GitHub ещё может отдавать старые файлы, поэтому проверяем несколько раз."""
    different: list[str] = []
    for attempt in range(attempts):
        if attempt:
            time.sleep(5)
        total, different = compare_site()
        if not different:
            return total
    raise CliError(
        f"На сайте отличаются файлы: {', '.join(different)}",
        "Возможно, ещё не обновился кэш. Повторить: ./klient site",
    )
