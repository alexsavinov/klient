import { useEffect, useState } from 'react';
import { listClients } from '@/data';
import { BackupPopup } from './BackupPopup';
import { isDue, postpone } from './schedule';

/** При запуске и возврате в приложение проверяет, не пора ли сделать копию, и сама её начинает. */
export function BackupReminder({ active }: { active: boolean }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // Не поверх формы, где человек уже что-то вводит, а только в списке клиентов.
    if (!active || open) return;
    const check = async () => {
      if (document.visibilityState !== 'visible' || !isDue()) return;
      if ((await listClients()).length) setOpen(true);
    };
    void check();
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, [active, open]);

  const later = () => {
    postpone();
    setOpen(false);
  };
  return open && <BackupPopup dismiss="Напомнить завтра" onDismiss={later} onSaved={() => setOpen(false)} />;
}
