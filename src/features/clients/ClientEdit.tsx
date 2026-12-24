import { useLiveQuery } from 'dexie-react-hooks';
import { Cake, Check, Phone } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { type Client, db, deleteClient, type Tag, type TagKey, toClient } from '@/data';
import { makeAvatar } from '@/features/media';
import { attempt } from '@/shared/lib';
import {
  Area,
  Fab,
  FacebookIcon,
  Field,
  IconField,
  InstagramIcon,
  PickFiles,
  readForm,
  TopBar,
  useForm,
} from '@/shared/ui';
import { Avatar } from './Avatar';
import { TagsEditor } from './tags';
import './clients.css';

export function ClientEdit() {
  const { id = 'new' } = useParams();
  const isNew = id === 'new';
  const client = useLiveQuery(async () => (isNew ? toClient({}) : ((await db.clients.get(id)) ?? null)), [id]);
  if (client === undefined) return null;
  if (client === null) return <Navigate to="/" replace />;
  return <ClientForm key={id} client={client} isNew={isNew} />;
}

function ClientForm({ client, isNew }: { client: Client; isNew: boolean }) {
  const navigate = useNavigate();
  const [avatar, setAvatar] = useState(client.avatar);
  const [tags, setTags] = useState(client.tags);
  const form = useForm({ valid: client.name !== '', changed: avatar !== client.avatar || tags !== client.tags });

  const changeTag = (key: TagKey, change: Partial<Tag>) =>
    setTags(current => ({ ...current, [key]: { ...current[key], ...change } }));
  const pickAvatar = ([file]: File[]) =>
    attempt(async () => {
      if (file) setAvatar(await makeAvatar(file));
    });

  const save = (e: FormEvent<HTMLFormElement>) => {
    const value = readForm(e);
    if (!value('name')) return alert('Введите имя');
    const next: Client = {
      id: isNew ? crypto.randomUUID() : client.id,
      name: value('name'),
      surname: value('surname'),
      phone: value('phone'),
      birth: value('birth'),
      notes: value('notes'),
      instagram: value('instagram'),
      facebook: value('facebook'),
      avatar,
      tags,
    };
    void attempt(async () => {
      await db.clients.put(next);
      form.allowLeave();
      await navigate(`/client/${next.id}`, { replace: true });
    });
  };
  const remove = () => {
    if (!confirm('Удалить клиента со всеми процедурами, фото и видео?')) return;
    void attempt(async () => {
      form.allowLeave();
      await deleteClient(client.id);
      await navigate('/', { replace: true });
    });
  };

  return (
    <>
      <TopBar title={isNew ? 'Новый клиент' : 'Карта клиента'} back={isNew ? '/' : `/client/${client.id}`} />
      <form onSubmit={save} onInput={form.onInput}>
        <div className="profile">
          <Avatar client={{ ...client, avatar }} large />
          <div className="grow">
            <PickFiles label={avatar ? 'Заменить фото' : 'Добавить фото'} accept="image/*" onPick={pickAvatar} />
            {avatar && (
              <button type="button" className="btn danger" onClick={() => setAvatar('')}>
                Убрать фото
              </button>
            )}
          </div>
        </div>
        <Field label="Имя" name="name" defaultValue={client.name} required />
        <Field label="Фамилия" name="surname" defaultValue={client.surname} />
        <hr />
        <IconField
          label="Номер телефона"
          icon={<Phone size={20} fill="currentColor" />}
          name="phone"
          type="tel"
          defaultValue={client.phone}
        />
        <IconField
          label="Facebook: ник или ссылка"
          icon={<FacebookIcon />}
          name="facebook"
          defaultValue={client.facebook}
          autoCapitalize="none"
          autoCorrect="off"
        />
        <IconField
          label="Instagram: ник или ссылка"
          icon={<InstagramIcon />}
          name="instagram"
          defaultValue={client.instagram}
          autoCapitalize="none"
          autoCorrect="off"
        />
        <IconField
          label="Дата рождения"
          icon={<Cake size={20} />}
          name="birth"
          type="date"
          defaultValue={client.birth}
        />
        <h2>Метки</h2>
        <TagsEditor tags={tags} onChange={changeTag} />
        <h2>Другое</h2>
        <Area label="Заметки" name="notes" defaultValue={client.notes} />
        <Fab label="Сохранить" Icon={Check} pale={!form.valid} />
      </form>
      {!isNew && (
        <button type="button" className="btn danger" onClick={remove}>
          Удалить клиента
        </button>
      )}
    </>
  );
}
