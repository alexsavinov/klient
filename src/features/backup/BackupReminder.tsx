import { useEffect, useState } from 'react';
import { listClients } from '@/data';
import { attempt } from '@/shared/lib';
import { Popup } from '@/shared/ui';
import { createBackup } from './createBackup';
import { saveFile } from './saveFile';
import { isDue, markSaved, postpone } from './schedule';

/**
 * При запуске и возврате в приложение проверяет, не пора ли сделать копию, и сам её собирает.
 * Сохранить её без нажатия нельзя: «Поделиться» Safari открывает только в ответ на касание.
 */
export function BackupReminder({ active }: { active: boolean }) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File>();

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

  useEffect(() => {
    if (!open) return;
    void attempt(async () => setFile(await createBackup()));
    return () => setFile(undefined);
  }, [open]);

  if (!open) return null;
  const later = () => {
    postpone();
    setOpen(false);
  };
  const save = (ready: File) =>
    attempt(async () => {
      if (!(await saveFile(ready))) return;
      markSaved();
      setOpen(false);
    });
  return (
    <Popup title={file ? 'Копия готова' : 'Делаю копию'} onClose={later}>
      <p className="muted">
        {file
          ? 'Нажмите «Сохранить» и выберите Google Диск или другое место.'
          : 'Пора сделать резервную копию. Не закрывайте приложение, это займёт немного времени.'}
      </p>
      <button type="button" className="btn" disabled={!file} onClick={() => file && save(file)}>
        {file ? `Сохранить (${(file.size / 1e6).toFixed(1)} МБ)` : 'Подождите…'}
      </button>
      <button type="button" className="btn alt" onClick={later}>
        Напомнить завтра
      </button>
    </Popup>
  );
}
