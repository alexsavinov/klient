// Правило проекта: в коммитах нет сведений об авторстве ИИ.
// Файл запускает и хук hooks/commit-msg, поэтому правило действует и для обычного git commit.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const FORBIDDEN = /co-authored-by|generated (?:with|by)|\b(?:claude|anthropic|opus|sonnet|haiku|fable)\b|🤖/i;

export const findAttribution = message => FORBIDDEN.exec(message)?.[0] ?? null;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // Строки с # — подсказки git, в коммит они не попадут.
  const text = readFileSync(process.argv[2], 'utf8')
    .split('\n')
    .filter(line => !line.startsWith('#'))
    .join('\n');
  const found = findAttribution(text);
  if (found) {
    console.error(`✗ Коммит отклонён: в сообщении есть «${found}». Сведения об авторстве ИИ в коммитах запрещены.`);
    process.exitCode = 1;
  }
}
