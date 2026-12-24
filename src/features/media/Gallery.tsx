import { useLiveQuery } from 'dexie-react-hooks';
import { Navigate, useParams } from 'react-router';
import { db, fullName, saveMedia } from '@/data';
import { TopBar } from '@/shared/ui';
import { AddMedia } from './AddMedia';
import { MediaGrid } from './MediaGrid';

export function Gallery() {
  const { id = '' } = useParams();
  const data = useLiveQuery(
    async () => ({
      client: await db.clients.get(id),
      media: (await db.media.where('clientId').equals(id).toArray()).sort((a, b) => b.created - a.created),
    }),
    [id],
  );
  if (!data) return null;
  if (!data.client) return <Navigate to="/" replace />;
  return (
    <>
      <TopBar title="Фото и видео" back={`/client/${id}`} />
      <h2>{fullName(data.client)}</h2>
      <MediaGrid items={data.media} />
      {data.media.length === 0 && <p className="empty">Пока ничего нет</p>}
      <AddMedia onAdd={item => saveMedia([item], id)} />
    </>
  );
}
