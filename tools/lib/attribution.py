"""Правило проекта: в коммитах нет сведений об авторстве ИИ."""

import re

_FORBIDDEN = re.compile(
    r"co-authored-by|generated (?:with|by)|\b(?:claude|anthropic|opus|sonnet|haiku|fable)\b|🤖", re.IGNORECASE
)


def find_attribution(message: str) -> str | None:
    match = _FORBIDDEN.search(message)
    return match[0] if match else None
