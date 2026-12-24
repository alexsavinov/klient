// Наборы тестов. Файл набора экспортирует функцию по умолчанию, она получает browser и shot.
export const suites = {
  'flow-safari': { file: './flow.mjs', browser: 'webkit', summary: 'все функции в движке Safari' },
  'flow-chrome': { file: './flow.mjs', browser: 'chromium', summary: 'все функции в Chrome' },
  migration: {
    file: './migration.mjs',
    browser: 'chromium',
    summary: 'данные самой первой версии и запуск без интернета',
  },
  update: { file: './update.mjs', browser: 'chromium', summary: 'новая версия включается сама и не стирает форму' },
};
