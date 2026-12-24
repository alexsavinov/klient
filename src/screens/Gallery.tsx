import { Navigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { saveMedia } from '../media';
import { AddMedia, Header, MediaGrid } from '../ui';

export function Gallery() {
  const { id = '' } = useParams();
  const data = useLiveQuery(async () => ({
    client: await db.clients.get(id),
    media: (await db.media.where('clientId').equals(id).toArray()).sort((a, b) => b.created - a.created),
  }), [id]);
  if (!data) return null;
  if (!data.client) return <Navigate to="/" replace />;
  return (
    <>
      <Header to={`/client/${id}`} back={data.client.name} />
      <h1 className="form-title">Фото и видео</h1>
      <MediaGrid items={data.media} />
      {data.media.length === 0 && <p className="empty">Пока ничего нет</p>}
      <AddMedia onAdd={item => saveMedia([item], id)} />
    </>
  );
}
