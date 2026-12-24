import { useLiveQuery } from 'dexie-react-hooks';
import { Pencil } from 'lucide-react';
import { Navigate, useParams } from 'react-router';
import { db } from '@/data';
import { MediaGrid } from '@/features/media';
import { formatDate } from '@/shared/lib';
import { Fab, TopBar } from '@/shared/ui';

const Section = ({ label, text }: { label: string; text: string }) =>
  text && (
    <div className="card">
      <span className="muted">{label}</span>
      <p>{text}</p>
    </div>
  );

export function ProcedureView() {
  const { clientId = '', id = '' } = useParams();
  const data = useLiveQuery(
    async () => ({
      procedure: await db.procedures.get(id),
      media: await db.media.where('procedureId').equals(id).sortBy('created'),
    }),
    [id],
  );
  if (!data) return null;
  const { procedure, media } = data;
  if (!procedure) return <Navigate to={`/client/${clientId}`} replace />;
  return (
    <>
      <TopBar title="Процедура" back={`/client/${clientId}`} />
      <h2>{procedure.title}</h2>
      <p className="muted">{formatDate(procedure.date)}</p>
      <Section label="Что сделано, препараты" text={procedure.details} />
      <Section label="Рекомендации по уходу" text={procedure.care} />
      {media.length > 0 && (
        <>
          <h2>Фото и видео</h2>
          <MediaGrid items={media} />
        </>
      )}
      <Fab label="Изменить" Icon={Pencil} to={`/proc/${clientId}/${id}/edit`} />
    </>
  );
}
