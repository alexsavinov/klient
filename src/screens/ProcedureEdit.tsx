import type { FormEvent } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Procedure } from '../db';
import { Area, Field, Header } from '../ui';
import { attempt, readForm, today } from '../utils';

export function ProcedureEdit() {
  const { clientId = '', id = 'new' } = useParams();
  const isNew = id === 'new';
  const home = `/client/${clientId}`;
  const navigate = useNavigate();
  const proc = useLiveQuery(async (): Promise<Partial<Procedure> | null> => isNew ? { date: today() } : (await db.procedures.get(id)) ?? null, [id]);
  if (proc === undefined) return null;
  if (proc === null) return <Navigate to={home} replace />;

  const save = (e: FormEvent<HTMLFormElement>) => {
    const value = readForm(e);
    if (!value('title')) return alert('Введите название');
    const next: Procedure = {
      id: isNew ? crypto.randomUUID() : id, clientId,
      title: value('title'), date: value('date'), details: value('details'), care: value('care'),
    };
    void attempt(async () => { await db.procedures.put(next); navigate(home, { replace: true }); });
  };
  const remove = () => {
    if (!confirm('Удалить процедуру?')) return;
    void attempt(async () => { await db.procedures.delete(id); navigate(home, { replace: true }); });
  };
  return (
    <>
      <Header to={home} back="Отмена" />
      <h1 className="form-title">Процедура</h1>
      <form onSubmit={save}>
        <Field label="Название" name="title" defaultValue={proc.title} required />
        <Field label="Дата" name="date" type="date" defaultValue={proc.date} required />
        <Area label="Что сделано, препараты" name="details" defaultValue={proc.details} />
        <Area label="Рекомендации по уходу" name="care" defaultValue={proc.care} />
        <button className="btn">Сохранить</button>
      </form>
      {!isNew && <button className="btn danger" onClick={remove}>Удалить процедуру</button>}
    </>
  );
}
