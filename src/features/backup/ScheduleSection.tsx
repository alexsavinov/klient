import { useState } from 'react';
import { formatTime } from '@/shared/lib';
import { BackupPopup } from './BackupPopup';
import { getPeriod, lastBackup, PERIODS, type Period, setPeriod } from './schedule';

/** Отдельная секция: как часто делать копию при запуске и кнопка, чтобы сделать её прямо сейчас. */
export function ScheduleSection() {
  const [period, choosePeriod] = useState(getPeriod);
  const [open, setOpen] = useState(false);
  const saved = lastBackup();
  const change = (value: Period) => {
    setPeriod(value);
    choosePeriod(value);
  };
  const close = () => setOpen(false);
  return (
    <section className="card schedule">
      <h2>Копия на Google Диск</h2>
      <p className="muted">При запуске приложение само соберёт копию, останется выбрать Google Диск.</p>
      {(Object.keys(PERIODS) as Period[]).map(key => (
        <label key={key}>
          <input type="radio" name="period" checked={period === key} onChange={() => change(key)} />
          {PERIODS[key]}
        </label>
      ))}
      <button type="button" className="btn" onClick={() => setOpen(true)}>
        Сделать копию сейчас
      </button>
      <p className="muted center">{saved ? `Последняя копия: ${formatTime(saved)}` : 'Копий ещё не было'}</p>
      {open && <BackupPopup dismiss="Отмена" onDismiss={close} onSaved={close} />}
    </section>
  );
}
