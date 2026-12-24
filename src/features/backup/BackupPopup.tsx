import { useEffect, useState } from 'react';
import { attempt } from '@/shared/lib';
import { Popup } from '@/shared/ui';
import { createBackup } from './createBackup';
import { saveFile } from './saveFile';
import { markSaved } from './schedule';

interface BackupPopupProps {
  /** Надпись на кнопке отказа. */
  dismiss: string;
  onDismiss: () => void;
  onSaved: () => void;
}

/**
 * Сразу собирает копию и предлагает её сохранить.
 * Без нажатия сохранить нельзя: «Поделиться» Safari открывает только в ответ на касание.
 */
export function BackupPopup({ dismiss, onDismiss, onSaved }: BackupPopupProps) {
  const [file, setFile] = useState<File>();
  useEffect(() => {
    void attempt(async () => setFile(await createBackup()));
  }, []);

  const save = (ready: File) =>
    attempt(async () => {
      if (!(await saveFile(ready))) return;
      markSaved();
      onSaved();
    });
  return (
    <Popup title={file ? 'Копия готова' : 'Делаю копию'} onClose={onDismiss}>
      <p className="muted">
        {file
          ? 'Нажмите «Сохранить» и выберите Google Диск или другое место.'
          : 'Не закрывайте приложение, это займёт немного времени.'}
      </p>
      <button type="button" className="btn" disabled={!file} onClick={() => file && save(file)}>
        {file ? `Сохранить (${(file.size / 1e6).toFixed(1)} МБ)` : 'Подождите…'}
      </button>
      <button type="button" className="btn alt" onClick={onDismiss}>
        {dismiss}
      </button>
    </Popup>
  );
}
