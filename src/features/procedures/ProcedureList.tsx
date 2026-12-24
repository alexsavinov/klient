import { Paperclip } from 'lucide-react';
import { Link } from 'react-router';
import type { Media, Procedure } from '@/data';
import { formatDate } from '@/shared/lib';
import './procedures.css';

/** Процедуры в карте клиента. Скрепка показывает, сколько к процедуре приложено фото и видео. */
export const ProcedureList = ({ procedures, media }: { procedures: Procedure[]; media: Media[] }) =>
  procedures.map(p => {
    const attached = media.filter(m => m.procedureId === p.id).length;
    return (
      <Link key={p.id} className="procedure-row" to={`/proc/${p.clientId}/${p.id}`}>
        <span className="procedure-head">
          <b>{p.title}</b>
          <span className="muted">
            {attached > 0 && (
              <span className="clip" title={`Вложений: ${attached}`}>
                <Paperclip size={15} />
                {attached}
              </span>
            )}
            {formatDate(p.date)}
          </span>
        </span>
        {p.important && <p className="important-note">{p.important}</p>}
        {p.details && <p>{p.details}</p>}
      </Link>
    );
  });
