import { useLiveQuery } from 'dexie-react-hooks';
import { Check } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { db, deleteProcedure, type Media, type NewMedia, type Procedure, saveProcedure } from '@/data';
import { AddMedia, MediaGrid } from '@/features/media';
import { attempt, today } from '@/shared/lib';
import { Area, Fab, Field, readForm, TopBar, useForm } from '@/shared/ui';

export function ProcedureEdit() {
  const { clientId = '', id = '' } = useParams();
  const data = useLiveQuery(
    async () => ({
      client: await db.clients.get(clientId),
      procedure: id ? await db.procedures.get(id) : undefined,
      media: id ? await db.media.where('procedureId').equals(id).sortBy('created') : [],
    }),
    [clientId, id],
  );
  if (!data) return null;
  if (!data.client) return <Navigate to="/" replace />;
  if (id && !data.procedure) return <Navigate to={`/client/${clientId}`} replace />;
  return <ProcedureForm key={id} clientId={clientId} procedure={data.procedure} saved={data.media} />;
}

/** Вложения записываются в базу только при сохранении, чтобы выход без сохранения ничего не менял. */
function useAttachments(saved: Media[]) {
  const [added, setAdded] = useState<NewMedia[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  return {
    added,
    removed,
    changed: added.length > 0 || removed.length > 0,
    items: [...saved.filter(m => !removed.includes(m.id)), ...added.map(a => a.media)],
    add: (item: NewMedia) => setAdded(list => [...list, item]),
    remove: (id: string) => {
      if (saved.some(m => m.id === id)) setRemoved(list => [...list, id]);
      else setAdded(list => list.filter(i => i.media.id !== id));
    },
  };
}

function ProcedureForm({ clientId, procedure, saved }: { clientId: string; procedure?: Procedure; saved: Media[] }) {
  const navigate = useNavigate();
  const attachments = useAttachments(saved);
  const [busy, setBusy] = useState(false);
  const form = useForm({ valid: Boolean(procedure), changed: busy || attachments.changed });
  const home = procedure ? `/proc/${clientId}/${procedure.id}` : `/client/${clientId}`;

  const save = (e: FormEvent<HTMLFormElement>) => {
    const value = readForm(e);
    if (!value('title')) return alert('Введите название');
    const next: Procedure = {
      id: procedure?.id ?? crypto.randomUUID(),
      clientId,
      title: value('title'),
      date: value('date'),
      details: value('details'),
      care: value('care'),
    };
    void attempt(async () => {
      await saveProcedure(next, attachments.added, attachments.removed);
      form.allowLeave();
      await navigate(home, { replace: true });
    });
  };
  const remove = (id: string) => {
    if (!confirm('Удалить процедуру? Её фото и видео останутся в галерее клиента.')) return;
    void attempt(async () => {
      form.allowLeave();
      await deleteProcedure(id);
      await navigate(`/client/${clientId}`, { replace: true });
    });
  };

  return (
    <>
      <TopBar title={procedure ? 'Процедура' : 'Новая процедура'} back={home} />
      <form onSubmit={save} onInput={form.onInput}>
        <Field label="Название" name="title" defaultValue={procedure?.title} required />
        <Field label="Дата" name="date" type="date" defaultValue={procedure?.date ?? today()} required />
        <Area label="Что сделано, препараты" name="details" defaultValue={procedure?.details} />
        <Area label="Рекомендации по уходу" name="care" defaultValue={procedure?.care} />
        <MediaGrid items={attachments.items} onRemove={attachments.remove} />
        <AddMedia onAdd={attachments.add} onBusy={setBusy} />
        <Fab label="Сохранить" Icon={Check} pale={!form.valid || busy} disabled={busy} />
      </form>
      {procedure && (
        <button type="button" className="btn danger" onClick={() => remove(procedure.id)}>
          Удалить процедуру
        </button>
      )}
    </>
  );
}
