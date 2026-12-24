import type { FormEvent } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, deleteClient, type Client } from '../db';
import { Area, Field, Header } from '../ui';
import { attempt, readForm } from '../utils';

export function ClientEdit() {
  const { id = 'new' } = useParams();
  const isNew = id === 'new';
  const navigate = useNavigate();
  const client = useLiveQuery(async (): Promise<Partial<Client> | null> => isNew ? {} : (await db.clients.get(id)) ?? null, [id]);
  if (client === undefined) return null;
  if (client === null) return <Navigate to="/" replace />;

  const save = (e: FormEvent<HTMLFormElement>) => {
    const value = readForm(e);
    if (!value('name')) return alert('Введите имя');
    const next: Client = {
      id: isNew ? crypto.randomUUID() : id,
      name: value('name'), phone: value('phone'), birth: value('birth'), medical: value('medical'), notes: value('notes'),
    };
    void attempt(async () => { await db.clients.put(next); navigate(`/client/${next.id}`, { replace: true }); });
  };
  const remove = () => {
    if (!confirm('Удалить клиента со всеми процедурами и фото?')) return;
    void attempt(async () => { await deleteClient(id); navigate('/', { replace: true }); });
  };
  return (
    <>
      <Header to={isNew ? '/' : `/client/${id}`} back="Отмена" />
      <h1 className="form-title">{isNew ? 'Новый клиент' : 'Изменить'}</h1>
      <form onSubmit={save}>
        <Field label="Имя и фамилия" name="name" defaultValue={client.name} required />
        <Field label="Телефон" name="phone" type="tel" defaultValue={client.phone} />
        <Field label="Дата рождения" name="birth" type="date" defaultValue={client.birth} />
        <Area label="Аллергии и противопоказания" name="medical" defaultValue={client.medical} />
        <Area label="Заметки" name="notes" defaultValue={client.notes} />
        <button className="btn">Сохранить</button>
      </form>
      {!isNew && <button className="btn danger" onClick={remove}>Удалить клиента</button>}
    </>
  );
}
