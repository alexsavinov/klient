import { useRef } from 'react';
import { useNavigate } from 'react-router';
import { exportData, importData } from '../backup';
import { Header } from '../ui';
import { attempt } from '../utils';

export function Settings() {
  const fileInput = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const restore = async (file: File) => {
    const count = await importData(await file.text());
    alert(`Готово. Клиентов в копии: ${count}`);
    navigate('/');
  };
  return (
    <>
      <Header to="/" back="Клиенты" />
      <h1>Резервная копия</h1>
      <p>Данные хранятся только на этом устройстве. Если удалить приложение, они пропадут, поэтому время от времени сохраняйте копию.</p>
      <div className="card warn">Файл копии не зашифрован: в нём все данные и фото клиентов.</div>
      <button className="btn" onClick={() => void attempt(exportData)}>Сохранить копию</button>
      <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={e => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (file) void attempt(() => restore(file));
      }} />
      <button className="btn alt" onClick={() => fileInput.current?.click()}>Восстановить из копии</button>
    </>
  );
}
