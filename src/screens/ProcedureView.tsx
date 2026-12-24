import { Pencil } from 'lucide-react';
import { Navigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { Fab, MediaGrid, TopBar } from '../ui';
import { formatDate } from '../utils';

export function ProcedureView() {
  const { clientId = '', id = '' } = useParams();
  const data = useLiveQuery(async () => ({
    proc: await db.procedures.get(id),
    media: await db.media.where('procedureId').equals(id).sortBy('created'),
  }), [id]);
  if (!data) return null;
  const { proc, media } = data;
  if (!proc) return <Navigate to={`/client/${clientId}`} replace />;
  return (
    <>
      <TopBar title="Процедура" back={`/client/${clientId}`} />
      <h2>{proc.title}</h2>
      <p className="muted">{formatDate(proc.date)}</p>
      {proc.details && <div className="card"><span className="muted">Что сделано, препараты</span><p>{proc.details}</p></div>}
      {proc.care && <div className="card"><span className="muted">Рекомендации по уходу</span><p>{proc.care}</p></div>}
      {media.length > 0 && <><h2>Фото и видео</h2><MediaGrid items={media} /></>}
      <Fab label="Изменить" Icon={Pencil} to={`/proc/${clientId}/${id}/edit`} />
    </>
  );
}
