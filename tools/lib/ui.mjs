// Вывод в терминал и ошибки, понятные человеку.
const color = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = code => text => (color ? `\x1b[${code}m${text}\x1b[0m` : String(text));
export const bold = paint(1);
export const dim = paint(2);
export const red = paint(31);
export const green = paint(32);
export const yellow = paint(33);

/** Ожидаемая ошибка: печатается без стека, hint подсказывает, что делать дальше. */
export class CliError extends Error {
  constructor(message, hint) {
    super(message);
    this.hint = hint;
  }
}

export const ok = text => console.log(`${green('✓')} ${text}`);
export const warn = text => console.log(`${yellow('!')} ${text}`);
export const info = text => console.log(dim(text));

export function columns(rows) {
  const width = Math.max(...rows.map(r => r[0].length));
  return rows.map(([left, right]) => `  ${left.padEnd(width)}  ${right}`).join('\n');
}
