import { useState } from 'react';
import { useNavigate } from 'react-router';
import { attempt } from '@/shared/lib';
import { PickFiles, TopBar } from '@/shared/ui';
import './backup.css';
import { createBackup } from './createBackup';
import { importBackup } from './importBackup';
import { ScheduleSection } from './ScheduleSection';
import { saveFile } from './saveFile';
import { markSaved } from './schedule';

export function Backup() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<File>();
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    await attempt(fn);
    setBusy(false);
  };
  const create = () => run(async () => setFile(await createBackup()));
  const save = (ready: File) =>
    attempt(async () => {
      if (!(await saveFile(ready))) return;
      markSaved();
      setFile(undefined);
    });
  const restore = ([picked]: File[]) =>
    run(async () => {
      if (!picked) return;
      const count = await importBackup(picked);
      alert(`Готово. Клиентов в копии: ${count}`);
      await navigate('/');
    });
  return (
    <>
      <TopBar title="Резервная копия" back="/" />
      <p>
        Данные хранятся только на этом устройстве. Если удалить приложение, они пропадут, поэтому время от времени
        сохраняйте копию.
      </p>
      <div className="card warn">Файл копии не зашифрован: в нём все данные, фото и видео клиентов.</div>
      {/* Два шага: Safari открывает «Поделиться» только сразу после нажатия, а сборка копии занимает время. */}
      {file ? (
        <button type="button" className="btn" onClick={() => save(file)}>
          Сохранить файл ({(file.size / 1e6).toFixed(1)} МБ)
        </button>
      ) : (
        <button type="button" className="btn" disabled={busy} onClick={create}>
          {busy ? 'Подождите…' : 'Создать копию'}
        </button>
      )}
      <PickFiles
        label="Восстановить из копии"
        accept=".zip,.json,application/zip,application/json"
        busy={busy}
        onPick={restore}
      />
      <ScheduleSection />
    </>
  );
}
