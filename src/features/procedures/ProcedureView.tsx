import { useLiveQuery } from 'dexie-react-hooks';
import { Pencil } from 'lucide-react';
import { Navigate, useParams } from 'react-router';
import { getProcedure } from '@/data';
import { MediaGrid } from '@/features/media';
import { formatDate } from '@/shared/lib';
import { Fab, TopBar } from '@/shared/ui';

const Section = ({ label, text, important }: { label: string; text?: string; important?: boolean }) =>
  text && (
    <div className={important ? 'card important' : 'card'}>
      <span className="muted">{label}</span>
      <p>{text}</p>
    </div>
  );

export function ProcedureView() {
  const { clientId = '', id = '' } = useParams();
  const data = useLiveQuery(() => getProcedure(id), [id]);
  if (data === undefined) return null;
  if (data === null) return <Navigate to={`/client/${clientId}`} replace />;
  const { procedure, media } = data;
  return (
    <>
      <TopBar title="Процедура" back={`/client/${clientId}`} />
      <h2>{procedure.title}</h2>
      <p className="muted">{formatDate(procedure.date)}</p>
      <Section label="Важная информация" text={procedure.important} important />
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
