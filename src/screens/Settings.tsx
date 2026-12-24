import { useState } from 'react';
import { useNavigate } from 'react-router';
import { createBackup, importBackup, saveFile } from '../backup';
import { Header, PickFiles } from '../ui';
import { checkForUpdate, VERSION } from '../update';
import { attempt } from '../utils';

export function Settings() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<File>();
  const run = async (fn: () => Promise<void>) => { setBusy(true); await attempt(fn); setBusy(false); };
  return (
    <>
      <Header to="/" back="Клиенты" />
      <h1>Резервная копия</h1>
      <p>Данные хранятся только на этом устройстве. Если удалить приложение, они пропадут, поэтому время от времени сохраняйте копию.</p>
      <div className="card warn">Файл копии не зашифрован: в нём все данные, фото и видео клиентов.</div>
      {/* Два шага: Safari открывает «Поделиться» только сразу после нажатия, а сборка копии занимает время. */}
      {file
        ? <button className="btn" onClick={() => void attempt(() => saveFile(file))}>Сохранить файл ({(file.size / 1e6).toFixed(1)} МБ)</button>
        : <button className="btn" disabled={busy} onClick={() => void run(async () => setFile(await createBackup()))}>{busy ? 'Подождите…' : 'Создать копию'}</button>}
      <PickFiles label="Восстановить из копии" accept=".zip,.json,application/zip,application/json" busy={busy} onPick={([picked]) => void run(async () => {
        const count = await importBackup(picked!);
        alert(`Готово. Клиентов в копии: ${count}`);
        navigate('/');
      })} />
      <h2>Версия приложения</h2>
      <p>{VERSION}</p>
      <button className="btn alt" onClick={() => void attempt(async () => {
        alert(await checkForUpdate() ? 'Загружаю новую версию. Вернитесь к списку клиентов, она включится сама.' : 'У вас последняя версия.');
      })}>Проверить обновление</button>
    </>
  );
}
