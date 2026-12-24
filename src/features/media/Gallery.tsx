import { useLiveQuery } from 'dexie-react-hooks';
import { Navigate, useParams } from 'react-router';
import { fullName, getGallery, saveMedia } from '@/data';
import { TopBar } from '@/shared/ui';
import { AddMedia } from './AddMedia';
import { MediaGrid } from './MediaGrid';

export function Gallery() {
  const { id = '' } = useParams();
  const gallery = useLiveQuery(() => getGallery(id), [id]);
  if (gallery === undefined) return null;
  if (gallery === null) return <Navigate to="/" replace />;
  return (
    <>
      <TopBar title="Фото и видео" back={`/client/${id}`} />
      <h2>{fullName(gallery.client)}</h2>
      <MediaGrid items={gallery.media} />
      {gallery.media.length === 0 && <p className="empty">Пока ничего нет</p>}
      <AddMedia onAdd={item => saveMedia([item], id)} />
    </>
  );
}
