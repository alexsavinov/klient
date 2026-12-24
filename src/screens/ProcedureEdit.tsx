import { useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, deleteMedia, deleteProcedure, type Media, type Procedure } from '../db';
import { saveMedia, type NewMedia } from '../media';
import { AddMedia, Area, Fab, Field, MediaGrid, TopBar, useUnsaved } from '../ui';
import { attempt, readForm, today } from '../utils';

export function ProcedureEdit() {
  const { clientId = '', id = '' } = useParams();
  const data = useLiveQuery(async () => ({
    client: await db.clients.get(clientId),
    proc: id ? await db.procedures.get(id) : undefined,
    media: id ? await db.media.where('procedureId').equals(id).sortBy('created') : [],
  }), [clientId, id]);
  if (!data) return null;
  if (!data.client) return <Navigate to="/" replace />;
  if (id && !data.proc) return <Navigate to={`/client/${clientId}`} replace />;
  return <ProcedureForm key={id} clientId={clientId} proc={data.proc} saved={data.media} />;
}

// Вложения записываются в базу только при сохранении, чтобы выход без сохранения ничего не менял.
function ProcedureForm({ clientId, proc, saved }: { clientId: string; proc?: Procedure; saved: Media[] }) {
  const navigate = useNavigate();
  const [added, setAdded] = useState<NewMedia[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [valid, setValid] = useState(Boolean(proc));
  const [typed, setTyped] = useState(false);
  useUnsaved(typed || busy || added.length > 0 || removed.length > 0);
  const home = proc ? `/proc/${clientId}/${proc.id}` : `/client/${clientId}`;

  const save = (e: FormEvent<HTMLFormElement>) => {
    const value = readForm(e);
    if (!value('title')) return alert('Введите название');
    const next: Procedure = {
      id: proc?.id ?? crypto.randomUUID(), clientId,
      title: value('title'), date: value('date'), details: value('details'), care: value('care'),
    };
    void attempt(async () => {
      await db.transaction('rw', db.procedures, db.media, db.files, async () => {
        await db.procedures.put(next);
        await deleteMedia(removed);
        await saveMedia(added, clientId, next.id);
      });
      navigate(home, { replace: true });
    });
  };
  const remove = () => {
    if (!confirm('Удалить процедуру? Её фото и видео останутся в галерее клиента.')) return;
    void attempt(async () => { await deleteProcedure(proc!.id); navigate(`/client/${clientId}`, { replace: true }); });
  };
  return (
    <>
      <TopBar title={proc ? 'Процедура' : 'Новая процедура'} back={home} />
      <form onSubmit={save} onInput={e => { setTyped(true); setValid(e.currentTarget.checkValidity()); }}>
        <Field label="Название" name="title" defaultValue={proc?.title} required />
        <Field label="Дата" name="date" type="date" defaultValue={proc?.date ?? today()} required />
        <Area label="Что сделано, препараты" name="details" defaultValue={proc?.details} />
        <Area label="Рекомендации по уходу" name="care" defaultValue={proc?.care} />
        <MediaGrid items={[...saved.filter(m => !removed.includes(m.id)), ...added.map(a => a.media)]} onRemove={mediaId => {
          if (saved.some(m => m.id === mediaId)) setRemoved(r => [...r, mediaId]);
          else setAdded(a => a.filter(i => i.media.id !== mediaId));
        }} />
        <AddMedia onAdd={item => setAdded(a => [...a, item])} onBusy={setBusy} />
        <Fab label="Сохранить" Icon={Check} pale={!valid || busy} disabled={busy} />
      </form>
      {proc && <button className="btn danger" onClick={remove}>Удалить процедуру</button>}
    </>
  );
}
