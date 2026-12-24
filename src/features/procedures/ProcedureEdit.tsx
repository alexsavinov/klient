import { useLiveQuery } from 'dexie-react-hooks';
import { Check } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import {
  type Client,
  deleteProcedure,
  getClient,
  getProcedure,
  type Media,
  type NewMedia,
  type Procedure,
  saveProcedure,
} from '@/data';
import { AddMedia, MediaGrid } from '@/features/media';
import { AllergyNote } from '@/features/tags';
import { attempt, today } from '@/shared/lib';
import { Fab, Field, Note, readForm, TitleField, TopBar, useForm } from '@/shared/ui';

export function ProcedureEdit() {
  const { clientId = '', id = '' } = useParams();
  const data = useLiveQuery(() => loadForm(clientId, id), [clientId, id]);
  if (data === undefined) return null;
  // Нет клиента — карта клиента сама вернёт в список.
  if (data === null) return <Navigate to={`/client/${clientId}`} replace />;
  return <ProcedureForm key={id} client={data.client} procedure={data.procedure} saved={data.media} />;
}

const NEW = { procedure: undefined, media: [] as Media[] };
async function loadForm(clientId: string, id: string) {
  const [client, found] = await Promise.all([getClient(clientId), id ? getProcedure(id) : NEW]);
  return client && found && { client, ...found };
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

function ProcedureForm({ client, procedure, saved }: { client: Client; procedure?: Procedure; saved: Media[] }) {
  const clientId = client.id;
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
      important: value('important'),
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
        <TitleField label="Название процедуры" name="title" defaultValue={procedure?.title} required />
        <Field label="Дата" name="date" type="date" defaultValue={procedure?.date ?? today()} required />
        <MediaGrid items={attachments.items} onRemove={attachments.remove} />
        <AddMedia onAdd={attachments.add} onBusy={setBusy} asLink />
        <hr className="short" />
        <AllergyNote client={client} />
        <Note label="Важная информация" name="important" defaultValue={procedure?.important} kind="important" />
        <Note label="Что сделано, препараты" name="details" defaultValue={procedure?.details} />
        <Note label="Рекомендации по уходу" name="care" defaultValue={procedure?.care} />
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
