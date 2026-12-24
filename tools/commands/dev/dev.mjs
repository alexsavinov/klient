import { bin, live } from '../../lib/run.mjs';

export default {
  name: 'dev',
  group: 'Разработка',
  summary: 'запустить приложение с мгновенным обновлением при правках',
  details:
    'Работает до Ctrl+C. Установка на экран «Домой» и работа без интернета здесь не проверяются: для них preview.',
  options: {
    port: { type: 'string', short: 'p', value: 'номер', help: 'порт, по умолчанию 5173' },
    open: { type: 'boolean', short: 'o', help: 'сразу открыть в браузере' },
  },
  examples: ['dev', 'dev --port 3000 --open'],
  run: ({ opts }) =>
    live(bin('vite'), ['--port', opts.port ?? '5173', '--strictPort', ...(opts.open ? ['--open'] : [])]),
};
