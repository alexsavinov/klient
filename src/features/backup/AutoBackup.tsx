import { useEffect, useRef, useState } from 'react';
import { listClients } from '@/data';
import { Popup } from '@/shared/ui';
import './backup.css';
import { backupToDrive, continueBackup, dismissDriveState, isConnected, useDriveState } from './driveBackup';
import { isDue, postpone } from './schedule';

/**
 * При запуске и возврате в приложение проверяет, не пора ли сделать копию. Если Google Диск подключён, делает её молча,
 * если нет, один раз предлагает подключить.
 */
export function AutoBackup({ active }: { active: boolean }) {
  const [offer, setOffer] = useState(false);
  // После неудачи не повторяем на каждом экране: следующая попытка при новом запуске.
  const tried = useRef(false);

  useEffect(() => {
    if (continueBackup()) tried.current = true;
  }, []);

  useEffect(() => {
    // Только в списке клиентов: на других экранах человек может что-то вводить.
    if (!active) return;
    const check = async () => {
      if (tried.current || document.visibilityState !== 'visible' || !isDue()) return;
      if ((await listClients()).length === 0 || tried.current) return;
      tried.current = true;
      if (isConnected()) void backupToDrive({ quiet: true });
      else setOffer(true);
    };
    void check();
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, [active]);

  const later = () => {
    postpone();
    setOffer(false);
  };
  const connect = () => {
    setOffer(false);
    void backupToDrive();
  };
  return (
    <>
      <DriveStatus />
      {offer && (
        <Popup title="Копия на Google Диск" onClose={later}>
          <p className="muted">
            Подключите свой Google Диск один раз, и приложение само будет сохранять туда копию всех данных.
          </p>
          <button type="button" className="btn" onClick={connect}>
            Подключить Google Диск
          </button>
          <button type="button" className="btn alt" onClick={later}>
            Напомнить завтра
          </button>
        </Popup>
      )}
    </>
  );
}

/** Полоска внизу экрана: ничего не перекрывает и нажатий не требует. */
function DriveStatus() {
  const state = useDriveState();
  useEffect(() => {
    if (state.kind !== 'done') return;
    const timer = setTimeout(dismissDriveState, 5000);
    return () => clearTimeout(timer);
  }, [state]);

  if (state.kind === 'idle') return null;
  return (
    <div className={`drive-status ${state.kind}`} role="status">
      {state.kind === 'working' && 'Сохраняю копию на Google Диск. Не закрывайте приложение…'}
      {state.kind === 'done' && 'Копия сохранена на Google Диск'}
      {state.kind === 'error' && (
        <>
          {state.text}
          <button type="button" onClick={dismissDriveState}>
            Понятно
          </button>
        </>
      )}
    </div>
  );
}
