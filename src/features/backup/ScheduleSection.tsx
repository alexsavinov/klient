import { useState } from 'react';
import { formatTime } from '@/shared/lib';
import { backupToDrive, disconnect, isConnected, useDriveState } from './driveBackup';
import { getAccount } from './google/signIn';
import { getPeriod, lastBackup, PERIODS, type Period, setPeriod } from './schedule';

/** Отдельная секция: подключение Google Диска, как часто делать копию и кнопка, чтобы сделать её прямо сейчас. */
export function ScheduleSection() {
  const [period, choosePeriod] = useState(getPeriod);
  // Состояние меняется и при подключении, и после копии, поэтому секция всегда показывает свежие данные.
  const working = useDriveState().kind === 'working';
  const connected = isConnected();
  const saved = lastBackup();
  const [, refresh] = useState(0);

  const change = (value: Period) => {
    setPeriod(value);
    choosePeriod(value);
  };
  const turnOff = () => {
    if (!confirm('Отключить Google Диск? Уже сохранённые копии останутся на нём.')) return;
    disconnect();
    refresh(n => n + 1);
  };
  return (
    <section className="card schedule">
      <h2>Копия на Google Диск</h2>
      <p className="muted">
        {connected
          ? `Подключён ${getAccount()}. При запуске приложение само сохраняет туда копию.`
          : 'Подключите один раз, дальше приложение само будет сохранять копию при запуске.'}
      </p>
      {(Object.keys(PERIODS) as Period[]).map(key => (
        <label key={key}>
          <input type="radio" name="period" checked={period === key} onChange={() => change(key)} />
          {PERIODS[key]}
        </label>
      ))}
      <button type="button" className="btn" disabled={working} onClick={() => backupToDrive()}>
        {working ? 'Сохраняю…' : connected ? 'Сделать копию сейчас' : 'Подключить Google Диск'}
      </button>
      <p className="muted center">{saved ? `Последняя копия: ${formatTime(saved)}` : 'Копий ещё не было'}</p>
      {connected && !working && (
        <button type="button" className="btn danger" onClick={turnOff}>
          Отключить Google Диск
        </button>
      )}
    </section>
  );
}
